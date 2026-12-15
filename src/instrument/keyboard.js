import {NOTES} from './notes.js';

export function bindKeyboard(strike) {
    const keyMap = new Map(NOTES.map((note, index) => [note.key, index]));
    const physicalKeys = new Map();
    for (const [key, index] of keyMap) {
        const code = { "'": 'Quote', ';': 'Semicolon' }[key] ??
            (/^[0-9]$/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase());
        physicalKeys.set(code, index);
    }

    const held = new Set();
    window.addEventListener('keyup', event => held.delete(event.code));
    window.addEventListener('blur', () => held.clear());
    window.addEventListener('keydown', (e) => {
        if (e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
            document.querySelector('dialog[open]') || e.target.isContentEditable ||
            e.target.matches?.('input, textarea, select')) return;
        const index = physicalKeys.get(e.code) ?? keyMap.get(e.key.toLowerCase());
        if (index === undefined) return;
        e.preventDefault();
        held.add(e.code);
        strike(index, held.size === 1);
    });
}
