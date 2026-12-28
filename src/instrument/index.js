import {createCompactView} from './compact-view.js';
import {bindKeyboard} from './keyboard.js';
import {createLayoutDiagnostics} from './layout-diagnostics.js';
import {NOTES} from './notes.js';
import {createThreeView} from './three-view.js';

export function initInstrument({container, setFlightBand, water, instrument, labelMode, onStrike, onGesture, onWater, onCrossWater, unlockAudio}) {
    function strike(index, separate = true) {
        if (container.parentElement.inert) return;
        onStrike(NOTES[index]);
        onGesture(NOTES[index].id, separate);
    }

    // A touch beside the bars belongs to the water. It moves it without a note.
    function touchWater(x, y) {
        if (!container.parentElement.inert) onWater(x, y);
    }
    document.addEventListener('pointerdown', event => {
        if (!document.querySelector('dialog[open]') &&
            !event.target.closest('button, header, dialog, #calm, #canvas-container')) touchWater(event.clientX, event.clientY);
    });

    const compact = createCompactView(container, strike);
    const reportLayout = createLayoutDiagnostics(container.parentElement);
    const three = createThreeView({THREE: globalThis.THREE, container, setFlightBand, water, instrument, labelMode, strike, touchWater, onCrossWater, unlockAudio, reportLayout});
    document.body.classList.toggle('compact-only', !three);
    compact.update(instrument, labelMode);
    bindKeyboard(strike);

    return {
        setFold(time) {
            three?.setFold(time);
            compact.setFold(time);
        },
        // Where the bar is on the screen, so the water can answer from the same place.
        place(note) {
            const spot = compact.place(note.id);
            return spot ?? three?.place(note.index);
        },
        // Where a visitor can stand on the highest bar. Only the 3D instrument has room for one.
        perch: () => three?.perch() ?? null,
        animateNote(note) {
            compact.flash(note.id);
            three?.animateNote(note.index);
        },
        update(nextInstrument, nextLabelMode) {
            compact.update(nextInstrument, nextLabelMode);
            three?.refreshBarMaterials(nextInstrument, nextLabelMode);
        },
        resize() {
            if (three && container.clientWidth) three.updateViewport();
            else reportLayout?.(undefined, 'Compact');
        },
        // The path shares the water's view, and waits for it to appear.
        resettle: () => three?.resettle(),
        lookUp: () => three?.lookUp(),
        setWorld: world => three?.setTheme(world),
        setScaleHighlight(config) {
            three?.setScaleHighlight(config);
            compact.setScaleHighlight(config);
        },
    };
}
