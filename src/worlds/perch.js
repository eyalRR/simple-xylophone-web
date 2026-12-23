import {egret} from './valley-life.js';

// A small canvas over the instrument, for the egret that stands on the highest bar. It never
// takes a touch, so the bar under it still plays.
const SIZE = 120, GROUND = 96;

export function createPerch(container, spot) {
    const canvas = document.createElement('canvas');
    canvas.className = 'perch';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.hidden = true;
    container.append(canvas);
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    let hop = 1;
    return {
        startle() { if (!quiet.matches && !canvas.hidden) hop = 0; },
        hopping: () => hop < 1,
        paint(time, dt, visible) {
            hop = Math.min(1, hop + dt * 1.8);
            const place = visible > 0 ? spot() : null;
            const opacity = place ? visible * (1 - place.away) : 0;
            canvas.hidden = opacity <= 0;
            if (canvas.hidden) return;
            const ratio = Math.min(devicePixelRatio || 1, 3);
            const box = Math.round(SIZE * ratio);
            if (canvas.width !== box) canvas.width = canvas.height = box;
            canvas.style.transform = `translate(${place.x - SIZE / 2}px, ${place.y - GROUND}px)`;
            const ctx = canvas.getContext('2d');
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.clearRect(0, 0, SIZE, SIZE);
            ctx.lineCap = 'round';
            ctx.globalAlpha = opacity;
            // It hops when its bar is struck, and lifts away as the bars are released.
            ctx.translate(SIZE / 2, GROUND - 16 * Math.sin(hop * Math.PI) - 26 * place.away);
            ctx.scale(place.scale, place.scale);
            egret(ctx, time);
        },
    };
}
