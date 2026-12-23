import {createWorker} from './painter.js';

// One still close-up: the painting from a fixed place, and the creatures that pass through it.
// It lies over the wide view, so a scene can only dissolve in and out of the place it belongs to.
export function createShot({stage, wildlife, world, view, paper, size, planesAt}) {
    let worker;
    try { worker = createWorker(); } catch { /* Handled below. */ }
    if (!worker) return null;
    const layer = document.createElement('div');
    layer.className = 'film-shot';
    layer.style.opacity = '0';
    const [painting, life] = [0, 1].map(() => document.createElement('canvas'));
    layer.append(painting, life);
    // The wildlife canvas stays last in the stage.
    stage.insertBefore(layer, wildlife);

    // The picture may grow a little while it is watched, and needs no more pixels than the screen.
    const share = Math.min(1, Math.sqrt(3400000 / (size.w * size.h)));
    const fit = {...size, w: Math.round(size.w * share), h: Math.round(size.h * share)};
    const place = planesAt(view, fit);
    const names = ['lake', 'banks', 'grove', 'grass'];
    let ready = false, failed = false, last = null;
    worker.onmessage = ({data: planes}) => {
        painting.width = fit.w;
        painting.height = fit.h;
        const ctx = painting.getContext('2d', {alpha: false});
        for (const plane of Object.values(planes)) {
            ctx.drawImage(plane, 0, 0);
            plane.close();
        }
        ctx.drawImage(paper, 0, 0, fit.w, fit.h);
        worker.terminate();
        ready = true;
    };
    worker.onerror = () => { failed = true; worker.terminate(); };
    worker.postMessage({world, width: fit.w, height: fit.h, source: {width: size.width, height: size.height},
        frames: Object.fromEntries(names.map(name => [name, place(name)]))});

    return {
        view,
        ready: () => ready,
        failed: () => failed,
        state: () => last,
        paint(scene) {
            last = scene;
            layer.style.opacity = String(scene.opacity);
            layer.style.transform = `scale(${scene.push})`;
            if (scene.opacity > 0) wildlife.paintScene(life, view, scene);
        },
        // Let go of the scene without a cut, whatever was on the screen.
        fade(seconds) {
            worker.terminate();
            if (!last?.opacity) return layer.remove();
            layer.style.transition = `opacity ${seconds}s ease`;
            void layer.offsetWidth;
            layer.style.opacity = '0';
            setTimeout(() => layer.remove(), seconds * 1000 + 50);
        },
    };
}
