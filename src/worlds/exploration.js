import {closeUp, ease, glide, subjectAt} from './director.js';
import {createFilm, RULES, sceneAt} from './film.js';
import {createAwake} from './awake.js';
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
    let film = createFilm('bamboo'), shot, due = 0;
    const keepAwake = createAwake();
    const button = cameraControl(root, () => {
        root.classList.remove('touring');
        enabled = !enabled;
        show();
        // Asked for by hand, the first sign does not wait for a whole rest.
        resume(RULES.asked);
    });
    const aspect = () => root.clientWidth / root.clientHeight;
    const seconds = since => (performance.now() - since) / 1000;

    function stop() {
        clearTimeout(wake);
        cancelAnimationFrame(animation);
        if (!shot) return;
        shot.fade(1.2);
        shot = null;
        scene.direct({});
        scene.listen(view);
    }

    // The player always comes before the film. A touch during a close-up keeps its place and
    // hands over the camera. A touch while it is still faint returns to the wide view.
    function takeOver() {
        const state = shot?.state();
        if (state?.opacity > .5 && view.zoom === 1) {
            view = reframe(shot.view, state.push);
            reset.hidden = false;
            scene.draw(view, true);
        }
        stop();
    }

    function resume(rest = RULES.quiet) {
        if (leaving) return;
        stop();
        button.hidden = !scene || reduced.matches;
        button.setAttribute('aria-pressed', String(enabled && !reduced.matches));
        const playing = !button.hidden && enabled;
        keepAwake(playing);
        due = performance.now() + rest * 1000;
        if (playing && !document.hidden && !points.size) {
            wake = setTimeout(view.zoom > 1 ? withdraw : roll, rest * 1000);
        }
    }

    // Losing focus or a new screen shape stops a scene, but is not a touch: the rest goes on.
    const carryOn = () => resume(shot ? film.rest() : Math.max(RULES.retry, (due - performance.now()) / 1000));

    // One scene, from the first sign in the wide view until the wide view is alone again.
    function roll() {
        const plan = film.next(aspect(), scene.flight);
        shot = plan && scene.shot(plan.view);
        // Slower phones may still be preparing the painting.
        if (!shot) return resume(plan ? RULES.retry : film.rest());
        const began = performance.now();
        function advance() {
            const moment = {name: plan.name, ...sceneAt(seconds(began))};
            // A picture that is not ready in time is never shown half painted.
            if (moment.opacity > 0 && !shot.ready()) return resume(film.rest());
            scene.direct(moment);
            shot.paint(moment);
            const {zoom, x, y} = plan.view, near = 1 + (zoom - 1) * moment.listen;
            scene.listen({subject: plan.name, shot: reframe(plan.view, moment.push), amount: moment.listen,
                zoom: near, x: x * (near - 1) / (zoom - 1 || 1), y: y * (near - 1) / (zoom - 1 || 1)});
            if (moment.done) {
                film.complete(plan.name);
                resume(film.rest());
            } else animation = requestAnimationFrame(advance);
        }
        advance();
    }

    // After a long quiet up close, the film returns to the whole place with a dissolve of its own.
    function withdraw() {
        shot = scene.shot(view);
        if (!shot) return travel(overview);
        const requested = performance.now();
        let began;
        function advance() {
            if (!began) {
                if (shot.ready()) began = performance.now();
                else if (shot.failed() || seconds(requested) >= RULES.retry) {
                    stop();
                    return travel(overview);
                }
            }
            const time = began ? seconds(began) : 0;
            if (time > 1 && view.zoom > 1) {
                view = overview;
                reset.hidden = true;
                scene.draw(view);
            }
            const opacity = ease(time) * (1 - ease((time - 1) / RULES.dissolve));
            shot.paint({opacity, push: 1});
            if (time > 1) {
                const fading = reframe(shot.view, (1 + (shot.view.zoom - 1) * opacity) / shot.view.zoom);
                scene.listen({...fading, shot: shot.view, amount: opacity});
            }
            if (time > 1 + RULES.dissolve) resume(film.rest());
            else animation = requestAnimationFrame(advance);
        }
        advance();
    }

    // The player asked to come closer. This is the only time the camera travels.
    function visit(name) {
        travel(closeUp(name, aspect(), scene.world, scene.flight, 6));
    }

    function travel(target) {
        const move = glide(view, target);
        if (reduced.matches) return setView(move.frame(1));
        root.classList.add('touring');
        const began = performance.now();
        function advance() {
            const progress = seconds(began) / move.seconds;
            view = move.frame(progress);
            reset.hidden = view.zoom === 1;
            scene.draw(view, true);
            if (progress < 1) animation = requestAnimationFrame(advance);
            else resume();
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
        view = next;
        resume();
        root.classList.remove('touring');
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
        takeOver();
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
            const name = subjectAt(normalized(touch.x, touch.y), view, aspect(), 30 / root.clientHeight, scene.world, scene.flight);
            // From afar the swifts are not in the sky yet.
            if (name && (name !== 'swifts' || view.zoom > 1)) {
                stop();
                visit(name);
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
        window.addEventListener(type, () => { clear(); carryOn(); });
    }

    root.addEventListener('wheel', event => {
        if (!scene || leaving || event.target.closest('button')) return;
        event.preventDefault();
        if (points.size) return;
        takeOver();
        swipe = tap = null;
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1;
        // Trackpad pinch arrives as ctrl+wheel, in the opposite direction to ordinary scrolling.
        const delta = event.deltaY * unit * (event.ctrlKey ? -.01 : .00135);
        setView(reframe(view, Math.exp(Math.max(-.32, Math.min(.32, delta))),
            normalized(event.clientX, event.clientY)));
    }, {passive: false});

    document.addEventListener('keydown', event => {
        if (!scene || leaving || event.ctrlKey || event.metaKey || event.altKey) return;
        if (['Home', '0', '+', '=', '-'].includes(event.key)) takeOver();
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
        clear();
        cancelAnimationFrame(pendingFrame);
        scene?.dispose();
        scene = next;
        scene?.direct({});
        film = createFilm(scene?.world);
        view = overview;
        reset.hidden = true;
        draw();
        resume(film.rest());
    }

    // The film plays whenever the player comes to the landscape. A pause lasts for that visit.
    attach.welcome = () => { enabled = true; };

    // Back to calm: glide out to the whole landscape before the scene goes.
    attach.release = () => {
        if (!scene || reduced.matches || view.zoom === 1) return attach(null);
        clear();
        stop();
        leaving = true;
        button.hidden = reset.hidden = true;
        root.classList.remove('touring');
        const way = glide(view, overview);
        let progress = 0, last = performance.now();
        function advance(now) {
            progress += Math.min(80, Math.max(0, now - last)) / 3200;
            last = now;
            if (progress >= 1) return attach(null);
            view = way.frame(progress);
            scene.draw(view, true);
            animation = requestAnimationFrame(advance);
        }
        animation = requestAnimationFrame(advance);
    };
    return attach;
}
