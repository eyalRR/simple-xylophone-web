import {createValley} from './valley.js';
import {initExploration} from './exploration.js';
import {initMode} from './mode.js';

// Changing landscape from inside calm mode: a horizontal swipe anywhere, two edge arrows
// and the arrow keys. The arrows and the landscape dots rest fully transparent and only
// surface for a moment after the player touches or moves, so the scene stays undisturbed.
// The page is right to left: the next landscape sits to the left, as in the picker.
const AWAKE_MS = 2500;

export function initCalmSwitcher({root, currentWorld, switchWorld, setCurious}) {
    const worlds = [...document.querySelectorAll('.studio-worlds .env-btn')].map(button => ({
        key: button.dataset.env,
        name: button.querySelector('span').textContent,
    }));
    const panel = root.querySelector('.calm-switch');
    const dots = [...panel.querySelectorAll('.calm-dots i')];
    const caption = panel.querySelector('.calm-world-name');
    let idle;
    const area = document.querySelector('#instrument-area');
    const attach = initExploration(root, step, show);
    const mode = initMode(panel.querySelector('.calm-mode'), curious => {
        setCurious(curious);
        if (root.hidden) return;
        show();
        if (curious) enterValley();
        else attach.release();
    });
    function enterValley() {
        if (mode.curious() && !root.hidden && currentWorld() === 'bamboo' && area.classList.contains('departed')) {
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

    mode.start();

    function show(ms = AWAKE_MS) {
        panel.classList.add('awake');
        clearTimeout(idle);
        idle = setTimeout(() => panel.classList.remove('awake'), ms);
    }

    function update() {
        const index = worlds.findIndex(world => world.key === currentWorld());
        dots.forEach((dot, i) => dot.classList.toggle('active', i === index));
        caption.textContent = worlds[index]?.name ?? '';
        // Only the valley has more to discover.
        mode.offer(currentWorld() === 'bamboo');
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

    for (const button of panel.querySelectorAll('[data-step]')) {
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
        enter() {
            if (area.classList.contains('departed')) enterValley();
            else fold.observe(area, {attributes: true, attributeFilter: ['class']});
            update();
        },
        exit() {
            clearTimeout(idle);
            panel.classList.remove('awake');
            fold.disconnect();
            attach(null);
        },
    };
}
