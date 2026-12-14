import {OPEN_SECONDS, CLOSE_SECONDS} from '../instrument/fold.js';

const melody = ['C4', 'G4', 'E4', 'C4'];
export function initCalm({ instrument, transport, setAmbience, hasSound, audio }) {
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
    const hint = document.getElementById('calm-hint');
    const picker = document.getElementById('world-picker');
    const chart = hint.querySelector('.constellation');
    const compactChart = chart.cloneNode(true);
    picker.append(compactChart);
    const charts = [chart, compactChart].map(svg => svg.querySelectorAll('.stars path'));
    let timeout;
    function showProgress(count) {
        picker.classList.toggle('tracing', count > 0);
        hint.classList.toggle('complete', count === melody.length);
        for (const stars of charts) {
            stars.forEach((star, i) => star.classList.toggle('lit', i < count));
        }
    }
    function reset() {
        clearTimeout(timeout);
        progress = 0;
        showProgress(0);
    }
    function canEnter() {
        return (
            root.hidden && !area.inert &&
            !document.hidden &&
            record.dataset.mode === 'idle' &&
            !document.querySelector('dialog[open]')
        );
    }
    function listen(note, separate) {
        if (!separate || !canEnter()) return reset();
        let now = performance.now();
        if (progress && (now - started > 5000 || melody[progress] !== note)) reset();
        if (melody[progress] !== note) return;
        if (!progress) {
            started = now;
            timeout = setTimeout(reset, 5000);
        }
        progress++;
        showProgress(progress);
        if (progress === melody.length) {
            enter();
        }
    }
    function transition(leaving) {
        cancelAnimationFrame(frame);
        area.classList.remove('departed');
        const from = phase;
        const target = Number(leaving);
        const start = performance.now();
        const duration = (leaving ? OPEN_SECONDS : CLOSE_SECONDS) * 1000;
        function animate(now) {
            const delta = Math.max(0, now - start) / duration;
            const previous = phase;
            phase = reducedMotion.matches ? target :
                leaving ? Math.min(1, from + delta) : Math.max(0, from - delta);
            const time = phase * OPEN_SECONDS;
            instrument.setFold(time);
            if (!reducedMotion.matches && !document.hidden && Math.abs(previous - phase) < .16) {
                for (const cue of [.74, 2.54, 3.43]) {
                    if ((previous * OPEN_SECONDS < cue) !== (time < cue)) {
                        audio.mechanicalClick(cue === .74);
                    }
                }
            }
            if (phase !== target) frame = requestAnimationFrame(animate);
            else if (leaving) area.classList.add('departed');
            else area.inert = false;
        }
        animate(start);
    }
    function enter() {
        if (root.hidden && record.dataset.mode !== 'capturing') {
            clearTimeout(timeout);
            progress = 0;
            timeout = setTimeout(reset, 450);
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
            reset();
            if (previousSound !== hasSound()) {
                setAmbience(previousSound);
            }
            root.hidden = true;
            document.body.classList.remove('relaxing');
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
