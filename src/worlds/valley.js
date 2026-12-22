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
                    // WebGL ignores UNPACK_FLIP_Y for an ImageBitmap.
                    const bitmap = typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap;
                    if (bitmap) {
                        map.flipY = false;
                        map.repeat.y = -1;
                        map.offset.y = 1;
                    }
                    map.generateMipmaps = false;
                    map.minFilter = THREE.LinearFilter;
                    mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false}));
                    // Transferred pixels already include alpha. Multiplying twice darkens soft edges.
                    if (bitmap) {
                        mesh.material.blending = THREE.CustomBlending;
                        mesh.material.blendSrc = THREE.OneFactor;
                        mesh.material.blendDst = THREE.OneMinusSrcAlphaFactor;
                    }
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
    let refine, detailWorker, fallback, revision = 0;
    detail.style.opacity = '0';
    function reveal() {
        detail.style.transition = 'opacity .4s ease';
        detail.style.opacity = '1';
    }
    const tallLayout = matchMedia('(max-aspect-ratio: 2/3)');
    let renderer, layers, tall;
    let view = {zoom: 1, x: 0, y: 0};

    function releaseLayers() {
        for (const image of Object.values(layers ?? {})) image.close?.();
        layers = null;
    }

    function prepare(width, height, w, h) {
        if (scene.width !== w) scene.width = w;
        if (scene.height !== h) scene.height = h;
        if (tall !== tallLayout.matches) {
            tall = tallLayout.matches;
            renderer?.clear();
            releaseLayers();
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

    // Keep the final folding frame free. Split painting, context creation and
    // uploads across frames. A real gesture can take over at any point.
    let pending, idle, worker;
    function stopWarmup() {
        worker?.terminate();
        worker = null;
        cancelAnimationFrame(pending);
        if (window.cancelIdleCallback) cancelIdleCallback(idle);
    }
    function schedule(job) {
        pending = requestAnimationFrame(() => {
            if (window.requestIdleCallback) idle = requestIdleCallback(job);
            else job();
        });
    }
    function createWorker() {
        if (typeof VALLEY_WORKER === 'string') {
            const url = URL.createObjectURL(new Blob([VALLEY_WORKER], {type:'text/javascript'}));
            try { return new Worker(url); } finally { URL.revokeObjectURL(url); }
        }
        return new Worker('./src/worlds/valley-worker.js', {type:'module'});
    }
    function warm() {
        if (document.hidden || view.zoom !== 1) return;
        const {width, height, w, h} = dimensions();
        if (!w || !h) return;
        tall = tallLayout.matches;
        if (!window.OffscreenCanvas || !window.Worker) return;
        try {
            worker = createWorker();
        } catch {
            return; // The synchronous path remains available on the first zoom.
        }
        worker.onerror = () => stopWarmup();
        worker.onmessage = ({data}) => {
            if (!worker || view.zoom !== 1) return;
            detailWorker = worker;
            worker = null;
            detailWorker.onmessage = ({data:{id,bitmap}}) => {
                if (id === revision) {
                    detail.width = bitmap.width;
                    detail.height = bitmap.height;
                    detail.getContext('2d').drawImage(bitmap,0,0);
                    reveal();
                }
                bitmap.close();
            };
            detailWorker.onerror = () => {
                detailWorker.terminate();
                detailWorker = null;
                fallback?.();
            };
            layers = data;
            schedule(() => {
                renderer = makeRenderer(scene);
                const stack = Object.values(layers).map(image => ({image, x: 0, y: 0, width: 1, height: 1}));
                let count = 0;
                function upload() {
                    renderer.paint(stack.slice(0, ++count));
                    if (count < stack.length) schedule(upload);
                }
                schedule(upload);
            });
        };
        worker.postMessage({width, height});
    }
    schedule(warm);

    function draw(next, automatic = false) {
        if (view.zoom === 1 && next.zoom === 1) return;
        stopWarmup();
        revision++;
        fallback = null;
        if (detail.style.opacity === '1') {
            detail.style.transition = automatic ? 'opacity .36s ease' : 'none';
            detail.style.opacity = '0';
        }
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
            if (name === 'paper' && zoom > 1) return {x:0,y:0,width:w,height:h};
            const k = planeScale(name, zoom);
            return {x: (lake.x - w / 2) * k + w / 2, y: (lake.y - h / 2) * k + h / 2,
                width: lake.width * k, height: lake.height * k};
        }
        renderer.paint(Object.entries(layers).map(([name, image]) => ({image, ...planeFrame(name)})));
        // Keep the lightweight planes responsive while pinching. Replay the
        // vector paths into a viewport-sized crop once movement settles.
        refine = setTimeout(() => {
            const source = {width, height};
            fallback = () => {
                detail.width = w;
                detail.height = h;
                paintWorldPreview(detail,'bamboo',() => detail,{source,frame:planeFrame});
                reveal();
            };
            if (!detailWorker) return fallback();
            const frames = Object.fromEntries(Object.keys(depth).map(key => [key,planeFrame(key)]));
            detailWorker.postMessage({width:w,height:h,id:revision,frames,source});
        }, 100);
    }
    const refresh = () => draw(view);
    const resize = new ResizeObserver(refresh);
    resize.observe(root);
    document.addEventListener('visibilitychange', refresh);
    scene.addEventListener('webglcontextrestored', refresh);
    return {
        draw,
        time: wildlife.valleyTime,
        heron: wildlife.heron,
        dispose() {
            stopWarmup();
            detailWorker?.terminate();
            resize.disconnect();
            document.removeEventListener('visibilitychange', refresh);
            scene.removeEventListener('webglcontextrestored', refresh);
            clearTimeout(refine);
            detail.remove();
            wildlife.dispatchEvent(new CustomEvent('valleyview', {detail: {zoom: 1, x: 0, y: 0}}));
            renderer?.dispose();
            releaseLayers();
            scene.remove();
        },
    };
}
