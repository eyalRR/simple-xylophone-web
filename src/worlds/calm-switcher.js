import {createValley} from './valley.js';
import {initExploration} from './exploration.js';

// Changing landscape from inside calm mode: a horizontal swipe anywhere, two edge arrows
// and the arrow keys. The arrows and the landscape dots rest fully transparent and only
// surface for a moment after the player touches or moves, so the scene stays undisturbed.
// The page is right to left: the next landscape sits to the left, as in the picker.
const AWAKE_MS = 2500;

export function initCalmSwitcher({root, currentWorld, switchWorld}) {
    const worlds = [...document.querySelectorAll('.studio-worlds .env-btn')].map(button => ({
        key: button.dataset.env,
        name: button.querySelector('span').textContent,
    }));
    const panel = root.querySelector('.calm-switch');
    const dots = [...panel.querySelectorAll('.calm-dots i')];
    const caption = panel.querySelector('.calm-world-name');
    let idle, intro;
    const area = document.querySelector('#instrument-area');
    const attach = initExploration(root, step, show);
    function enterValley() {
        if (!root.hidden && currentWorld() === 'bamboo' && area.classList.contains('departed')) {
            attach(createValley(root));
        }
    }
    // Follow the actual last animation frame, including reduced motion and reversed folds.
    const fold = new MutationObserver(() => {
        if (area.classList.contains('departed')) {
            fold.disconnect();
            enterValley();
        }
    });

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
        attach(null);
        switchWorld(next.key, delta > 0 ? 'left' : 'right');
        update();
        enterValley();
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

    return {
        // Surface the control once, after the instrument has left the stage.
        enter(delay) {
            if (area.classList.contains('departed')) enterValley();
            else fold.observe(area, {attributes: true, attributeFilter: ['class']});
            update();
            clearTimeout(intro);
            intro = setTimeout(() => show(3000), delay);
        },
        exit() {
            clearTimeout(intro);
            clearTimeout(idle);
            panel.classList.remove('awake');
            fold.disconnect();
            attach(null);
        },
    };
}
