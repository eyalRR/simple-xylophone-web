// Changing landscape from inside calm mode: a horizontal swipe anywhere, two edge arrows
// and the arrow keys. The arrows and the landscape dots rest fully transparent and only
// surface for a moment after the player touches or moves, so the scene stays undisturbed.
// The page is right to left: the next landscape sits to the left, as in the picker.
const SWIPE_DISTANCE = 48;
const SWIPE_TIME = 600;
const AWAKE_MS = 2500;

export function initCalmSwitcher({root, currentWorld, switchWorld}) {
    const worlds = [...document.querySelectorAll('.studio-worlds .env-btn')].map(button => ({
        key: button.dataset.env,
        name: button.querySelector('span').textContent,
    }));
    const panel = root.querySelector('.calm-switch');
    const dots = [...panel.querySelectorAll('.calm-dots i')];
    const caption = panel.querySelector('.calm-world-name');
    let idle, intro, swipe;

    function show(ms = AWAKE_MS) {
        panel.classList.add('awake');
        clearTimeout(idle);
        idle = setTimeout(() => panel.classList.remove('awake'), ms);
    }

    function update() {
        const index = worlds.findIndex(world => world.key === currentWorld());
        dots.forEach((dot, i) => dot.classList.toggle('active', i === index));
        caption.textContent = worlds[index]?.name ?? '';
        return index;
    }

    // step +1 brings the next landscape in from the left, -1 the previous one from the right.
    function step(delta) {
        const index = update();
        const next = worlds[(index + delta + worlds.length) % worlds.length];
        switchWorld(next.key, delta > 0 ? 'left' : 'right');
        update();
        show();
    }

    for (const button of panel.querySelectorAll('button')) {
        button.addEventListener('click', () => step(Number(button.dataset.step)));
    }

    document.addEventListener('keydown', event => {
        if (root.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft') step(1);
        else if (event.key === 'ArrowRight') step(-1);
        else return;
        event.preventDefault();
    });

    root.addEventListener('pointerdown', event => {
        show();
        if (event.target.closest('button')) return;
        swipe = {id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now()};
    });
    root.addEventListener('pointermove', () => show());
    root.addEventListener('pointerup', event => {
        if (swipe?.id !== event.pointerId) return;
        const dx = event.clientX - swipe.x;
        const dy = event.clientY - swipe.y;
        const quick = performance.now() - swipe.time < SWIPE_TIME;
        swipe = null;
        // Dragging the scene to the right pulls in its left neighbour, the next landscape.
        if (quick && Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx > 0 ? 1 : -1);
    });
    root.addEventListener('pointercancel', () => { swipe = null; });

    return {
        // Surface the control once, after the instrument has left the stage.
        enter(delay) {
            update();
            clearTimeout(intro);
            intro = setTimeout(() => show(3000), delay);
        },
        exit() {
            clearTimeout(intro);
            clearTimeout(idle);
            panel.classList.remove('awake');
            swipe = null;
        },
    };
}
