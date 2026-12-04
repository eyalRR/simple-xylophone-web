import {readFileSync} from 'node:fs';
import toneMidi from '@tonejs/midi';

const [file, trackIndex = '0', transpose = '0', tempo] = process.argv.slice(2);
if (!file || !/^\d+$/.test(trackIndex) || !/^-?\d+$/.test(transpose)) {
    throw new Error('Usage: npm run import:midi -- file.mid [track index] [semitones] [BPM]');
}
const midi = new toneMidi.Midi(readFileSync(file));
const track = midi.tracks[Number(trackIndex)];
if (!track?.notes.length) throw new Error('The selected track has no notes.');
const bpm = Number(tempo ?? midi.header.tempos[0]?.bpm ?? 120);
if (!Number.isFinite(bpm) || bpm <= 0) throw new Error('BPM must be positive.');

const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const origin = track.notes[0].ticks;
const secondsOffset = track.notes[0].time;
// Preserve tempo changes in imported MIDI by expressing elapsed time on the selected BPM grid.
const beat = value => Number(value.toFixed(5));
const notes = track.notes.map(note => {
    const pitch = note.midi + Number(transpose);
    if (pitch < 60 || pitch > 84) {
        throw new Error(`${note.name} lies outside C4–C6 after transposition.`);
    }
    const beatStart = midi.header.tempos.length > 1
        ? (note.time - secondsOffset) * bpm / 60
        : (note.ticks - origin) / midi.header.ppq;
    const duration = midi.header.tempos.length > 1
        ? note.duration * bpm / 60
        : note.durationTicks / midi.header.ppq;
    return [names[pitch % 12] + (Math.floor(pitch / 12) - 1),
        beat(beatStart), beat(duration), beat(note.velocity)];
});
console.log(JSON.stringify({bpm, notes}));
