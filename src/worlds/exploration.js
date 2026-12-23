import {createDirector, journey, subjectAt} from './director.js';
import {cameraControl} from './camera-control.js';

// Normalized screen coordinates, with the origin at the upper left.
const overview = {zoom: 1, x: 0, y: 0};
const center = {x: .5, y: .5};
const maxZoom = 25;

export function reframe(view, factor, from = center, to = from) {
    const zoom = Math.min(maxZoom, Math.max(1, view.zoom * factor));
    if (zoom <= 1.000001) return overview;
    const ratio = zoom / view.zoom;
    function move(axis) {
        const offset = to[axis] - (from[axis] - view[axis]) * ratio;
        return Math.max(1 - zoom, Math.min(0, offset));
    }
    return {zoom, x: move('x'), y: move('y')};
}

export function initExploration(root, step, show, touchWater) {
    const points = new Map();
    let scene, swipe, tap, pendingFrame;
    let view = overview;
    let leaving = false;
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.hidden = true;
    reset.id = 'calm-overview';
    reset.textContent = 'לתצפית';
    root.querySelector('.calm-tools').append(reset);

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let enabled = true, wake, animation;
    let director = createDirector();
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
        if (leaving) return;
        stop();
        button.hidden = !scene || reduced.matches;
        button.setAttribute('aria-pressed', String(enabled && !reduced.matches));
        if (!button.hidden && enabled && !document.hidden && !points.size) {
            wake = setTimeout(() => start(), delay);
        }
    }

    // A tapped creature is visited at a brisker pace than the ones the director picks.
    function start(asked) {
        const aspect = root.clientWidth / root.clientHeight;
        const name = asked ?? director.choose(aspect, scene.time(), scene.flight, view);
        if (!name && view.zoom === 1) {
            director.complete(null);
            resume();
            return;
        }
        const shot = journey(view, name, aspect, Math.random()*2-1, scene.flight, scene.world);
        if (reduced.matches) return setView(shot.frame(1, scene.time()));
        root.classList.add('touring');
        let elapsed = 0, last = performance.now();
        function advance(now) {
            const pace = asked && elapsed < 1000 * shot.seconds ? 2.4 : 1;
            elapsed += pace * Math.min(80, Math.max(0, now-last));
            last = now;
            const progress = elapsed / (1000 * shot.seconds);
            view = shot.frame(progress, scene.time());
            reset.hidden = view.zoom === 1;
            scene.draw(view, true);
            if (elapsed < 1000*(shot.seconds+shot.track)) animation = requestAnimationFrame(advance);
            else {
                director.complete(name);
                resume(shot.track ? 200 : name === 'lilies' ? 12000 : 6500 + Math.random()*3500);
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
        swipe = tap = null;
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
        if (leaving) attach(null);
        if (scene) {
            show();
            resume();
        }
        if (points.size) swipe = tap = null;
        if (event.target.closest('button') || points.size >= 2) return;
        if (!points.size && view.zoom === 1) {
            swipe = {x: event.clientX, y: event.clientY, time: performance.now()};
        }
        // Without the camera a touch reaches the water itself.
        if (!scene) touchWater(event.clientX, event.clientY);
        if (!points.size) tap = {x: event.clientX, y: event.clientY, time: performance.now()};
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
        const from = swipe, touch = tap;
        swipe = tap = null;
        if (scene && touch && performance.now() - touch.time < 500 &&
            Math.hypot(event.clientX - touch.x, event.clientY - touch.y) < 9) {
            const name = subjectAt(normalized(touch.x, touch.y), view,
                root.clientWidth / root.clientHeight, 30 / root.clientHeight, scene.world, scene.flight);
            if (name) {
                stop();
                start(name);
                return;
            }
        }
        if (!from) return;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        if (performance.now() - from.time < 600 && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            step(dx > 0 ? 1 : -1);
        } else show();
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
        root.addEventListener(type, event => {
            if (points.delete(event.pointerId)) { swipe = tap = null; resume(); }
        });
    }
    for (const type of ['blur', 'resize']) {
        window.addEventListener(type, () => { clear(); resume(); });
    }

    root.addEventListener('wheel', event => {
        if (!scene || leaving || event.target.closest('button')) return;
        event.preventDefault();
        if (points.size) return;
        swipe = tap = null;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1;
        // Trackpad pinch arrives as ctrl+wheel, in the opposite direction to ordinary scrolling.
        const delta = event.deltaY * unit * (event.ctrlKey ? -.01 : .00135);
        setView(reframe(view, Math.exp(Math.max(-.32, Math.min(.32, delta))),
            normalized(event.clientX, event.clientY)));
    }, {passive: false});

    document.addEventListener('keydown', event => {
        if (!scene || leaving || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Home' || event.key === '0') home();
        else if (event.key === '+' || event.key === '=') setView(reframe(view, 1.25));
        else if (event.key === '-') setView(reframe(view, 1 / 1.25));
        else return;
        event.preventDefault();
    });

    function attach(next) {
        stop();
        leaving = false;
        root.classList.remove('touring');
        director = createDirector(Math.random, next?.world);
        clear();
        cancelAnimationFrame(pendingFrame);
        scene?.dispose();
        scene = next;
        view = overview;
        reset.hidden = true;
        draw();
        resume();
    }

    // Back to calm: glide out to the whole landscape before the scene goes.
    attach.release = () => {
        if (!scene || reduced.matches || view.zoom === 1) return attach(null);
        clear();
        stop();
        leaving = true;
        button.hidden = reset.hidden = true;
        root.classList.remove('touring');
        const shot = journey(view, null, root.clientWidth / root.clientHeight);
        let progress = 0, last = performance.now();
        function advance(now) {
            progress += Math.min(80, Math.max(0, now - last)) / 3200;
            last = now;
            if (progress >= 1) return attach(null);
            view = shot.frame(progress, scene.time());
            scene.draw(view, true);
            animation = requestAnimationFrame(advance);
        }
        animation = requestAnimationFrame(advance);
    };
    return attach;
}
