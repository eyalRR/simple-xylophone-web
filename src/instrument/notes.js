export const NOTES = [
    // 15 Natural Lower Bars (posIndex 0..14)
    { id: 'C4',  freq: 261.63,  he: 'דו',   en: 'C',  isSharp: false, posIndex: 0,  key: 'a', hue: 0.02 },
    { id: 'D4',  freq: 293.66,  he: 'רה',   en: 'D',  isSharp: false, posIndex: 1,  key: 's', hue: 0.08 },
    { id: 'E4',  freq: 329.63,  he: 'מי',   en: 'E',  isSharp: false, posIndex: 2,  key: 'd', hue: 0.14 },
    { id: 'F4',  freq: 349.23,  he: 'פה',   en: 'F',  isSharp: false, posIndex: 3,  key: 'f', hue: 0.24 },
    { id: 'G4',  freq: 392.00,  he: 'סול',  en: 'G',  isSharp: false, posIndex: 4,  key: 'g', hue: 0.36 },
    { id: 'A4',  freq: 440.00,  he: 'לה',   en: 'A',  isSharp: false, posIndex: 5,  key: 'h', hue: 0.48 },
    { id: 'B4',  freq: 493.88,  he: 'סי',   en: 'B',  isSharp: false, posIndex: 6,  key: 'j', hue: 0.56 },
    { id: 'C5',  freq: 523.25,  he: 'דו',   en: 'C',  isSharp: false, posIndex: 7,  key: 'k', hue: 0.64 },
    { id: 'D5',  freq: 587.33,  he: 'רה',   en: 'D',  isSharp: false, posIndex: 8,  key: 'l', hue: 0.72 },
    { id: 'E5',  freq: 659.25,  he: 'מי',   en: 'E',  isSharp: false, posIndex: 9,  key: ';', hue: 0.78 },
    { id: 'F5',  freq: 698.46,  he: 'פה',   en: 'F',  isSharp: false, posIndex: 10, key: "'", hue: 0.84 },
    { id: 'G5',  freq: 783.99,  he: 'סול',  en: 'G',  isSharp: false, posIndex: 11, key: 'z', hue: 0.89 },
    { id: 'A5',  freq: 880.00,  he: 'לה',   en: 'A',  isSharp: false, posIndex: 12, key: 'x', hue: 0.93 },
    { id: 'B5',  freq: 987.77,  he: 'סי',   en: 'B',  isSharp: false, posIndex: 13, key: 'c', hue: 0.96 },
    { id: 'C6',  freq: 1046.50, he: 'דו',   en: 'C',  isSharp: false, posIndex: 14, key: 'v', hue: 0.00 },

    // 10 Sharp Upper Bars ("שחורים"), accurately skipping E-F & B-C gaps
    { id: 'C#4', freq: 277.18,  he: 'דו#',  en: 'C#', isSharp: true,  posIndex: 0.5,  key: 'w', hue: 0.05 },
    { id: 'D#4', freq: 311.13,  he: 'רה#',  en: 'D#', isSharp: true,  posIndex: 1.5,  key: 'e', hue: 0.11 },
    { id: 'F#4', freq: 369.99,  he: 'פה#',  en: 'F#', isSharp: true,  posIndex: 3.5,  key: 't', hue: 0.30 },
    { id: 'G#4', freq: 415.30,  he: 'סול#', en: 'G#', isSharp: true,  posIndex: 4.5,  key: 'y', hue: 0.42 },
    { id: 'A#4', freq: 466.16,  he: 'לה#',  en: 'A#', isSharp: true,  posIndex: 5.5,  key: 'u', hue: 0.52 },
    { id: 'C#5', freq: 554.37,  he: 'דו#',  en: 'C#', isSharp: true,  posIndex: 7.5,  key: 'o', hue: 0.68 },
    { id: 'D#5', freq: 622.25,  he: 'רה#',  en: 'D#', isSharp: true,  posIndex: 8.5,  key: 'p', hue: 0.75 },
    { id: 'F#5', freq: 739.99,  he: 'פה#',  en: 'F#', isSharp: true,  posIndex: 10.5, key: '1', hue: 0.86 },
    { id: 'G#5', freq: 830.61,  he: 'סול#', en: 'G#', isSharp: true,  posIndex: 11.5, key: '2', hue: 0.91 },
    { id: 'A#5', freq: 932.33,  he: 'לה#',  en: 'A#', isSharp: true,  posIndex: 12.5, key: '3', hue: 0.95 }
].map((note, index) => ({
    ...note,
    index,
    pan: (note.posIndex / 14 * 2 - 1) * .72,
}));

export const NOTES_BY_PITCH = new Map(NOTES.map(note => [note.id, note]));
