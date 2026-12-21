import {itinerary, journey} from './director.js';
import {cameraControl} from './camera-control.js';

// Normalized screen coordinates, with the origin at the upper left.
const overview = {zoom: 1, x: 0, y: 0};
const center = {x: .5, y: .5};
const maxZoom = 5;

export function reframe(view, factor, from = center, to = from) {
    // A gesture can take over a close-up without snapping back to 5x.
    const limit = view.zoom > maxZoom ? 11 : maxZoom;
    const zoom = Math.min(limit, Math.max(1, view.zoom * factor));
    if (zoom <= 1.000001) return overview;
    const ratio = zoom / view.zoom;
    function move(axis) {
        const offset = to[axis] - (from[axis] - view[axis]) * ratio;
        return Math.max(1 - zoom, Math.min(0, offset));
    }
    return {zoom, x: move('x'), y: move('y')};
}

export function initExploration(root, step, show) {
    const points = new Map();
    let scene, swipe, pendingFrame;
    let view = overview;
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.hidden = true;
    reset.id = 'calm-overview';
    reset.textContent = 'לתצפית';
    root.querySelector('.calm-tools').append(reset);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let enabled = true, wake, animation;
    const recent = [];
    const preference = 'bamboo.autoCamera';
    try { enabled = localStorage.getItem(preference) !== 'off'; } catch {}
    const button = cameraControl(root, () => {
        root.classList.remove('touring');
        enabled = !enabled;
        try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
        show();
        resume(0);
    });

    function stop() {
        clearTimeout(wake);
        cancelAnimationFrame(animation);
    }

    function resume(delay = 11000) {
        stop();
        button.hidden = !scene || reduced.matches;
        button.setAttribute('aria-pressed', String(enabled && !reduced.matches));
        if (!button.hidden && enabled && !document.hidden && !points.size) {
            wake = setTimeout(start, delay);
        }
    }

    function start() {
        const aspect = root.clientWidth / root.clientHeight;
        const name = itinerary(aspect, recent);
        if (!name && view.zoom === 1) {
            recent.length = 0;
            resume();
            return;
        }
        root.classList.add('touring');
        const shot = journey(view, name, aspect, recent.length ? Math.random()*2-1 : 0);
        let elapsed = 0, last = performance.now();
        function advance(now) {
            elapsed += Math.min(80, Math.max(0, now-last));
            last = now;
            const progress = elapsed / (1000 * shot.seconds);
            view = shot.frame(progress, scene.time());
            reset.hidden = view.zoom === 1;
            scene.draw(view);
            if (progress < 1) animation = requestAnimationFrame(advance);
            else {
                recent.push(name);
                if (recent.length > 12) recent.splice(0,3);
                resume(name === 'lilies' ? 12000 : recent.length === 1 ? 9000 : 8500 + Math.random()*6000);
            }
        }
        animation = requestAnimationFrame(advance);
    }

    reduced.addEventListener('change', () => {
        root.classList.remove('touring');
        resume();
    });
    document.addEventListener('visibilitychange', () => resume());

    function draw() {
        pendingFrame = 0;
        scene?.draw(view);
    }

    function setView(next) {
        resume();
        root.classList.remove('touring');
        view = next;
        reset.hidden = view.zoom === 1;
        if (!pendingFrame) pendingFrame = requestAnimationFrame(draw);
    }

    function clear() {
        swipe = null;
        points.clear();
    }

    function home() {
        clear();
        if (document.activeElement === reset) root.querySelector('#calm-exit').focus({preventScroll:true});
        setView(overview);
    }
    reset.addEventListener('click', home);

    function normalized(x, y) {
        return {x: x / root.clientWidth, y: y / root.clientHeight};
    }

    function gesture() {
        const [a, b] = points.values();
        if (!b) return {focus: normalized(a.x, a.y), span: 1};
        return {
            focus: normalized((a.x + b.x) / 2, (a.y + b.y) / 2),
            span: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y)),
        };
    }

    root.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        if (scene) {
            show();
            resume();
        }
        if (points.size) swipe = null;
        if (event.target.closest('button') || points.size >= 2) return;
        if (!points.size && view.zoom === 1) {
            swipe = {x: event.clientX, y: event.clientY, time: performance.now()};
        }
        stop();
        points.set(event.pointerId, {x: event.clientX, y: event.clientY});
        root.setPointerCapture(event.pointerId);
    });

    root.addEventListener('pointermove', event => {
        const point = points.get(event.pointerId);
        if (!point) {
            if (event.pointerType === 'mouse' && !points.size) show();
            return;
        }
        if (!scene || (points.size === 1 && view.zoom === 1)) {
            point.x = event.clientX;
            point.y = event.clientY;
            return;
        }
        const before = gesture();
        point.x = event.clientX;
        point.y = event.clientY;
        const after = gesture();
        setView(reframe(view, after.span / before.span, before.focus, after.focus));
    });

    root.addEventListener('pointerup', event => {
        if (!points.delete(event.pointerId) || points.size) return;
        resume();
        const start = swipe;
        swipe = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (performance.now() - start.time < 600 && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            step(dx > 0 ? 1 : -1);
        } else show();
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
        root.addEventListener(type, event => {
            if (points.delete(event.pointerId)) { swipe = null; resume(); }
        });
    }
    for (const type of ['blur', 'resize']) {
        window.addEventListener(type, () => { clear(); resume(); });
    }

    root.addEventListener('wheel', event => {
        if (!scene || event.target.closest('button')) return;
        event.preventDefault();
        if (points.size) return;
        swipe = null;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1;
        // Trackpad pinch arrives as ctrl+wheel, in the opposite direction to ordinary scrolling.
        const delta = event.deltaY * unit * (event.ctrlKey ? -.01 : .00135);
        setView(reframe(view, Math.exp(Math.max(-.32, Math.min(.32, delta))),
            normalized(event.clientX, event.clientY)));
    }, {passive: false});

    document.addEventListener('keydown', event => {
        if (!scene || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Home' || event.key === '0') home();
        else if (event.key === '+' || event.key === '=') setView(reframe(view, 1.25));
        else if (event.key === '-') setView(reframe(view, 1 / 1.25));
        else return;
        event.preventDefault();
    });

    return function attach(next) {
        stop();
        root.classList.remove('touring');
        recent.length = 0;
        clear();
        cancelAnimationFrame(pendingFrame);
        scene?.dispose();
        scene = next;
        view = overview;
        reset.hidden = true;
        draw();
        resume();
    };
}
