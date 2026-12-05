import {createCompactView} from './compact-view.js';
import {bindKeyboard} from './keyboard.js';
import {NOTES} from './notes.js';
import {createThreeView} from './three-view.js';

export function initInstrument({container, instrument, labelMode, onStrike, unlockAudio}) {
    function strike(index) {
        onStrike(NOTES[index]);
    }

    const compact = createCompactView(container, strike);
    const three = createThreeView({THREE: globalThis.THREE, container, instrument, labelMode, strike, unlockAudio});
    document.body.classList.toggle('compact-only', !three);
    compact.update(instrument, labelMode);
    bindKeyboard(strike);

    return {
        animateNote(note) {
            compact.flash(note.id);
            three?.animateNote(note.index);
        },
        update(nextInstrument, nextLabelMode) {
            compact.update(nextInstrument, nextLabelMode);
            three?.refreshBarMaterials(nextInstrument, nextLabelMode);
        },
        resize: () => three?.updateViewport(),
        setWorld: world => three?.setTheme(world),
    };
}
