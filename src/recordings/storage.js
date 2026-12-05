import {NOTES_BY_PITCH} from '../instrument/notes.js';

export const TAKE_PREFIX = 'xylophone:take:v1:';

export function decodeTake(key, json) {
    if (!key.startsWith(TAKE_PREFIX)) return null;
    let take;
    try {
        take = JSON.parse(json);
    } catch {
        return null;
    }
    if (!take || take.id !== key.slice(TAKE_PREFIX.length) || !Number.isSafeInteger(take.created) ||
        !Number.isFinite(new Date(take.created).getTime()) || !Number.isSafeInteger(take.duration) ||
        take.duration < 0 || !Array.isArray(take.notes) || !take.notes.length) return null;

    let previous = 0;
    for (const note of take.notes) {
        if (!Array.isArray(note)) return null;
        const [ms, pitch, instrument] = note;
        if (!Number.isSafeInteger(ms) || ms < previous || ms > take.duration ||
            !NOTES_BY_PITCH.has(pitch) || !['xylophone', 'metallophone'].includes(instrument)) return null;
        previous = ms;
    }
    return take;
}
