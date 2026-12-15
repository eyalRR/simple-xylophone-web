const melody = ['C4', 'G4', 'E4', 'C4'];
export function initCalm({ instrument, transport, setAmbience, hasSound }) {
    let root = document.getElementById('calm'),
        area = document.getElementById('instrument-area'),
        exitButton = document.getElementById('calm-exit'),
        record = document.getElementById('record-toggle'),
        reducedMotion = matchMedia('(prefers-reduced-motion: reduce)'),
        progress = 0,
        started,
        returnFocus,
        previousSound,
        frame,
        phase = 0;
    function reset() {
        progress = 0;
    }
    function canEnter() {
        return (
            root.hidden &&
            !document.hidden &&
            record.dataset.mode === 'idle' &&
            !document.querySelector('dialog[open]')
        );
    }
    function listen(note, separate) {
        if (!separate || !canEnter()) return reset();
        let now = performance.now();
        if (now - started > 5e3 || melody[progress] !== note) {
            reset();
        }
        if (!progress) {
            started = now;
        }
        if (melody[progress] === note) {
            progress++;
        }
        if (progress === melody.length) {
            enter();
        }
    }
    let bars = [...area.querySelectorAll('.compact-bar')];
    function transition(leaving) {
        cancelAnimationFrame(frame);
        area.classList.remove('departed');
        let from = phase,
            to = Number(leaving),
            start = performance.now();
        function animate(now) {
            let fraction = reducedMotion.matches ? 1 : Math.min(1, (now - start) / 1200);
            phase = from + (to - from) * fraction;
            area.style.opacity = String(1 - phase * phase);
            instrument.liftBars(phase);
            for (let bar of bars) {
                let rise = Math.max(0, phase * 1.6 - Number(bar.dataset.index) * 0.025);
                bar.style.transform = phase
                    ? 'translateY(-' + rise * rise * 55 + 'px) rotate(' + rise * 12 + 'deg)'
                    : '';
            }
            if (fraction < 1) {
                frame = requestAnimationFrame(animate);
            } else {
                if (leaving) {
                    area.classList.add('departed');
                } else {
                    area.style.opacity = '';
                }
            }
        }
        animate(start);
    }
    function enter() {
        if (root.hidden && record.dataset.mode !== 'capturing') {
            reset();
            returnFocus = document.activeElement;
            previousSound = hasSound();
            transport.stop();
            root.hidden = false;
            document.body.classList.add('relaxing');
            area.inert = true;
            exitButton.focus({
                preventScroll: true,
            });
            transition(true);
        }
    }
    function exit() {
        if (!root.hidden) {
            if (previousSound !== hasSound()) {
                setAmbience(previousSound);
            }
            root.hidden = true;
            document.body.classList.remove('relaxing');
            area.inert = false;
            transition(false);
            instrument.resize();
            returnFocus?.focus({
                preventScroll: true,
            });
        }
    }
    new MutationObserver(reset).observe(record, {
        attributes: true,
        attributeFilter: ['data-mode'],
    });
    document.addEventListener('visibilitychange', reset);
    document.addEventListener(
        'click',
        (event) => {
            if (!area.contains(event.target)) {
                reset();
            }
        },
        true,
    );
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !root.hidden) {
            exit();
        }
    });
    exitButton.addEventListener('click', exit);
    document.getElementById('calm-sound').addEventListener('click', () => setAmbience(!hasSound()));
    return {listen};
}
