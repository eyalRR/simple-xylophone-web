import {paintWorldPreview} from './artwork.js';

const depth = {lake: 0, banks: .036, grove: .082, grass: .11, paper: 0};
export function planeScale(name, zoom) {
    return 1 + depth[name] * (1 - 1 / zoom);
}

function surface(width, height) {
    return Object.assign(document.createElement('canvas'), {width, height});
}

// Each plane is painted in the same coordinates as the original landscape.
function paintPlanes(width, height) {
    const layers = {lake: surface(width, height)};
    paintWorldPreview(layers.lake, 'bamboo', name => {
        layers[name] = surface(width, height);
        return layers[name];
    });
    return layers;
}

function makeRenderer(canvas) {
    const context = window.THREE && (canvas.getContext('webgl2') || canvas.getContext('webgl'));
    if (!context) {
        const ctx = canvas.getContext('2d');
        return {
            paint(planes) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                for (const {image, x, y, width, height} of planes) ctx.drawImage(image, x, y, width, height);
            },
            clear() {},
            dispose() {},
        };
    }
    const renderer = new THREE.WebGLRenderer({canvas, context});
    const camera = new THREE.OrthographicCamera(0, 1, 1, 0, .1, 10);
    camera.position.z = 5;
    const scene = new THREE.Scene();
    const geometry = new THREE.PlaneGeometry(1, 1);
    const meshes = new Map();
    function clear() {
        for (const mesh of meshes.values()) {
            scene.remove(mesh);
            mesh.material.map.dispose();
            mesh.material.dispose();
        }
        meshes.clear();
    }
    return {
        paint(planes) {
            renderer.setViewport(0, 0, canvas.width, canvas.height);
            for (const {image, x, y, width, height} of planes) {
                let mesh = meshes.get(image);
                if (!mesh) {
                    const map = new THREE.CanvasTexture(image);
                    map.generateMipmaps = false;
                    map.minFilter = THREE.LinearFilter;
                    mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false}));
                    mesh.renderOrder = meshes.size;
                    meshes.set(image, mesh);
                    scene.add(mesh);
                }
                mesh.scale.set(width / canvas.width, height / canvas.height, 1);
                mesh.position.set((x + width / 2) / canvas.width, 1 - (y + height / 2) / canvas.height, 0);
            }
            renderer.render(scene, camera);
        },
        clear,
        dispose() {
            clear();
            geometry.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}

export function createValley(root) {
    const stage = document.getElementById('world-stage');
    const wildlife = stage.lastElementChild;
    const scene = surface(1, 1);
    const detail = surface(1, 1);
    let refine;
    const tallLayout = matchMedia('(max-aspect-ratio: 2/3)');
    let renderer, layers, tall;
    let view = {zoom: 1, x: 0, y: 0};

    function prepare(width, height, w, h) {
        if (scene.width !== w) scene.width = w;
        if (scene.height !== h) scene.height = h;
        if (tall !== tallLayout.matches) {
            tall = tallLayout.matches;
            renderer?.clear();
            layers = null;
        }
        renderer ??= makeRenderer(scene);
        layers ??= paintPlanes(width, height);
    }

    function dimensions() {
        const ratio = Math.min(devicePixelRatio, 3, 4096 / Math.max(root.clientWidth, root.clientHeight),
            Math.sqrt(8400000 / (root.clientWidth * root.clientHeight)));
        return {
            w: Math.round(root.clientWidth * ratio), h: Math.round(root.clientHeight * ratio),
            width: tallLayout.matches ? 640 : 1680, height: tallLayout.matches ? 1160 : 984,
        };
    }

    // Upload the textures off screen before the first gesture. The original
    // picture remains visible until the user actually moves the camera.
    function warm() {
        if (renderer || document.hidden) return;
        const {w, h, width, height} = dimensions();
        if (!w || !h) return;
        prepare(width, height, w, h);
        renderer.paint(Object.values(layers).map(image => ({image, x: 0, y: 0, width: w, height: h})));
    }
    const idle = window.requestIdleCallback ? requestIdleCallback(warm) : setTimeout(warm, 80);

    function draw(next) {
        if (view.zoom === 1 && next.zoom === 1) return;
        view = next;
        clearTimeout(refine);
        if (next.zoom === 1) {
            scene.remove();
            detail.remove();
            wildlife.dispatchEvent(new CustomEvent('valleyview', {detail: view}));
            return;
        }
        if (!scene.isConnected) {
            stage.insertBefore(scene, wildlife);
            stage.insertBefore(detail, wildlife);
        }
        detail.style.display = 'none';
        const {w, h, width, height} = dimensions();
        if (!w || !h) return;
        prepare(width, height, w, h);
        const scale = Math.max(w / width, h / height);
        const {zoom, x, y} = view;
        const lake = {
            width: width * scale * zoom,
            height: height * scale * zoom,
            x: (w - width * scale) * zoom / 2 + x * w,
            y: (h - height * scale) * zoom / 2 + y * h,
        };
        wildlife.dispatchEvent(new CustomEvent('valleyview', {detail: view}));
        // Near planes slide away from the optical centre. Their overscan
        // grows with travel, so the original cut edges stay off screen.
        function planeFrame(name) {
            const k = planeScale(name, zoom);
            return {x: (lake.x - w / 2) * k + w / 2, y: (lake.y - h / 2) * k + h / 2,
                width: lake.width * k, height: lake.height * k};
        }
        renderer.paint(Object.entries(layers).map(([name, image]) => ({image, ...planeFrame(name)})));
        // Keep the lightweight planes responsive while pinching. Replay the
        // vector paths into a viewport-sized crop once movement settles.
        refine = setTimeout(() => {
            if (detail.width !== w) detail.width = w;
            if (detail.height !== h) detail.height = h;
            paintWorldPreview(detail, 'bamboo', () => detail, {
                source: {width, height}, frame: planeFrame,
            });
            detail.style.display = 'block';
        }, 100);
    }
    const refresh = () => draw(view);
    const resize = new ResizeObserver(refresh);
    resize.observe(root);
    document.addEventListener('visibilitychange', refresh);
    scene.addEventListener('webglcontextrestored', refresh);
    return {
        draw,
        dispose() {
            if (window.requestIdleCallback) cancelIdleCallback(idle);
            else clearTimeout(idle);
            resize.disconnect();
            document.removeEventListener('visibilitychange', refresh);
            scene.removeEventListener('webglcontextrestored', refresh);
            clearTimeout(refine);
            detail.remove();
            wildlife.dispatchEvent(new CustomEvent('valleyview', {detail: {zoom: 1, x: 0, y: 0}}));
            renderer?.dispose();
            scene.remove();
        },
    };
}
