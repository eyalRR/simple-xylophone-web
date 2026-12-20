import {paintWorldPreview} from './artwork.js';
import {paintLife} from './valley-life.js';

const depth = {lake: 0, banks: .036, grove: .082, grass: .11, paper: 0};
function planeScale(name, zoom) {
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
    const life = surface(1, 1);
    let refine;
    const ctx = life.getContext('2d');
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    const tallLayout = matchMedia('(max-aspect-ratio: 2/3)');
    stage.insertBefore(scene, wildlife);
    stage.insertBefore(detail, wildlife);
    stage.insertBefore(life, wildlife);
    scene.style.display = 'none';
    let renderer, layers, lake, tall, frame, last = 0, seconds = 0;
    let view = {zoom: 1, x: 0, y: 0};

    function animate(now) {
        frame = 0;
        if (!quiet.matches && !document.hidden) {
            seconds += Math.min(.1, (now - last) / 1000);
            last = now;
            frame = requestAnimationFrame(tick);
        }
        ctx.clearRect(0, 0, life.width, life.height);
        ctx.save();
        ctx.translate(lake.x, lake.y);
        paintLife(ctx, lake.width, lake.height, seconds, tall,
            planeScale('banks', view.zoom), planeScale('grass', view.zoom));
        ctx.restore();
    }
    function tick(now) {
        if (now - last >= 40) animate(now);
        else frame = requestAnimationFrame(tick);
    }

    function draw(next) {
        view = next;
        clearTimeout(refine);
        detail.style.display = 'none';
        const ratio = Math.min(devicePixelRatio, 3, 4096 / Math.max(root.clientWidth, root.clientHeight),
            Math.sqrt(8400000 / (root.clientWidth * root.clientHeight)));
        const w = Math.round(root.clientWidth * ratio);
        const h = Math.round(root.clientHeight * ratio);
        if (!w || !h) return;
        for (const canvas of [scene, life]) {
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;
        }
        if (tall !== tallLayout.matches) {
            tall = tallLayout.matches;
            renderer?.clear();
            layers = null;
        }
        const width = tall ? 640 : 1680;
        const height = tall ? 1160 : 984;
        const scale = Math.max(w / width, h / height);
        const {zoom, x, y} = view;
        lake = {
            width: width * scale * zoom,
            height: height * scale * zoom,
            x: (w - width * scale) * zoom / 2 + x * w,
            y: (h - height * scale) * zoom / 2 + y * h,
        };
        wildlife.dispatchEvent(new CustomEvent('valleyview', {detail: view}));
        scene.style.display = zoom === 1 ? 'none' : 'block';
        if (zoom > 1) {
            renderer ??= makeRenderer(scene);
            layers ??= paintPlanes(width, height);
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
        } else {
            // Use the same seeded foliage and meadow at rest as on the first pinch.
            if (detail.width !== w) detail.width = w;
            if (detail.height !== h) detail.height = h;
            paintWorldPreview(detail, 'bamboo', () => detail, {
                source: {width, height}, frame: () => lake,
            });
            detail.style.display = 'block';
        }
        cancelAnimationFrame(frame);
        animate(performance.now());
    }
    const refresh = () => draw(view);
    const resize = new ResizeObserver(refresh);
    resize.observe(root);
    document.addEventListener('visibilitychange', refresh);
    quiet.addEventListener('change', refresh);
    scene.addEventListener('webglcontextrestored', refresh);
    refresh();
    return {
        draw,
        dispose() {
            resize.disconnect();
            cancelAnimationFrame(frame);
            document.removeEventListener('visibilitychange', refresh);
            quiet.removeEventListener('change', refresh);
            scene.removeEventListener('webglcontextrestored', refresh);
            clearTimeout(refine);
            detail.remove();
            wildlife.dispatchEvent(new CustomEvent('valleyview', {detail: {zoom: 1, x: 0, y: 0}}));
            renderer?.dispose();
            scene.remove();
            life.remove();
        },
    };
}
