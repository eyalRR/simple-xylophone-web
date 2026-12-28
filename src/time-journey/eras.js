// Virtuosic original compositions (~20 seconds per era) and unified catalog for "קיצור תולדות הצליל".
// Note tuple format: [pitch, startBeat, durationBeats, velocity]
// For 'duet' eras, a 5th element selects the voice: 'xylophone' | 'metallophone'.

/** Short original 4-note signature motif echoed subtly in the finale. */
export const SIGNATURE_MOTIF = [
    ['C5', 0, 0.75, 0.72],
    ['G4', 0.75, 0.75, 0.68],
    ['A4', 1.5, 0.75, 0.74],
    ['E5', 2.25, 1.75, 0.80],
];

// Helper to keep layered polyphonic voices cleanly sorted by startBeat.
function score(entries) {
    return entries
        .slice()
        .sort((a, b) => a[1] - b[1]);
}

// Helper for rapid runs / arpeggios / tremolos.
function run(pitches, startBeat, step, duration, velStart, velEnd = velStart, voice) {
    return pitches.map((pitch, i) => {
        const t = pitches.length > 1 ? i / (pitches.length - 1) : 0;
        const vel = +(velStart + (velEnd - velStart) * t).toFixed(3);
        const beat = +(startBeat + i * step).toFixed(4);
        return voice ? [pitch, beat, duration, vel, voice] : [pitch, beat, duration, vel];
    });
}

// Helper for simultaneous chords (or subtly rolled chords).
function chord(pitches, startBeat, duration, velocity, spread = 0, voice) {
    return pitches.map((pitch, i) => {
        const beat = +(startBeat + i * spread).toFixed(4);
        return voice ? [pitch, beat, duration, velocity, voice] : [pitch, beat, duration, velocity];
    });
}

// 1. Prehistoric (~19.3s at 112 BPM, 36 beats) — Virtuosic marimba-style pentatonic interlock & firelight cadenza
const prehistoricNotes = score([
    // Hypnotic 3+3+2 wooden bass ostinato across all 9 bars (beats 0..36)
    ...Array.from({length: 9}, (_, bar) => {
        const b = bar * 4;
        const accent = bar >= 4 && bar < 8 ? 0.92 : 0.86;
        return [
            ['C4', b + 0, 0.45, accent],
            ['G4', b + 0.75, 0.4, 0.68],
            ['C4', b + 1.5, 0.45, accent - 0.04],
            ['D4', b + 2.25, 0.35, 0.66],
            ['G4', b + 3.0, 0.4, 0.74],
            ['C4', b + 3.5, 0.4, 0.80],
        ];
    }).flat(),

    // Section A (beats 0..12): earthy pentatonic call-and-response with quick wooden grace flams
    ...run(['C5', 'D5', 'E5', 'G5', 'E5', 'D5'], 1.0, 0.375, 0.4, 0.74, 0.84),
    ['A5', 3.5, 0.5, 0.86], ['G5', 4.0, 0.5, 0.82],
    ...run(['E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5'], 5.0, 0.375, 0.42, 0.76, 0.86),
    ...chord(['E5', 'A5'], 8.0, 0.6, 0.86), ...chord(['D5', 'G5'], 8.75, 0.5, 0.80),
    ...chord(['C5', 'E5'], 9.5, 0.6, 0.84),
    ...run(['G4', 'A4', 'C5', 'D5', 'E5', 'G5'], 10.25, 0.25, 0.32, 0.70, 0.88),

    // Section B (beats 12..24): blazing double-time African marimba interlock
    ...run(['A5', 'G5', 'E5', 'G5', 'A5', 'C6', 'A5', 'G5'], 12.0, 0.25, 0.28, 0.82, 0.94),
    ...run(['E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'E5', 'D5'], 14.0, 0.25, 0.28, 0.78, 0.88),
    ...chord(['C5', 'G5'], 16.0, 0.45, 0.88), ...chord(['D5', 'A5'], 16.75, 0.45, 0.86),
    ...chord(['E5', 'C6'], 17.5, 0.5, 0.92),
    ...run(['C6', 'A5', 'G5', 'E5', 'D5', 'C5', 'A4', 'G4'], 18.25, 0.25, 0.28, 0.90, 0.74),
    ...run(['A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'A5'], 20.5, 0.25, 0.3, 0.76, 0.94),
    ...run(['G5', 'E5', 'G5', 'A5', 'C6', 'A5'], 22.5, 0.25, 0.3, 0.84, 0.92),

    // Section C (beats 24..36): ecstatic tribal cadenza sweeping C4 -> C6 and thundering home
    ...run(['C5', 'E5', 'G5', 'A5', 'C6', 'A5', 'G5', 'E5', 'D5', 'E5', 'G5', 'A5'], 24.0, 0.25, 0.28, 0.80, 0.94),
    ...run(['C6', 'A5', 'C6', 'A5', 'G5', 'E5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5'], 27.0, 0.25, 0.28, 0.92, 0.82),
    ...chord(['E5', 'G5', 'C6'], 30.0, 0.5, 0.94),
    ...run(['A5', 'G5', 'E5', 'D5', 'C5', 'A4', 'G4', 'E4'], 31.0, 0.25, 0.32, 0.88, 0.74),
    ...chord(['C4', 'G4', 'C5', 'E5'], 33.5, 0.6, 0.90),
    ...chord(['C4', 'G4', 'C5', 'G5'], 34.5, 1.3, 0.94),
]);

// 2. Medieval (~20.0s at 84 BPM, 28 beats) — Cathedral Organum blossoming into a virtuosic Dorian Estampie
const medievalNotes = score([
    // Section A (beats 0..8): majestic parallel-fifth cathedral organum with high bell echoes
    ...chord(['D4', 'A4'], 0, 1.8, 0.82), ['D5', 0.5, 1.3, 0.66],
    ...chord(['E4', 'B4'], 2, 0.9, 0.76), ...chord(['F4', 'C5'], 3, 0.9, 0.78),
    ...chord(['G4', 'D5'], 4, 1.8, 0.84), ['A5', 4.5, 1.4, 0.70],
    ...chord(['A4', 'E5'], 6, 1.8, 0.82), ...run(['G5', 'F5', 'E5', 'D5'], 7.0, 0.25, 0.35, 0.74, 0.68),

    // Section B (beats 8..20): sparkling medieval troubadour Estampie descant above open-fifth drone
    ...chord(['D4', 'A4'], 8, 1.8, 0.80),
    ...run(['D5', 'E5', 'F5', 'G5', 'A5', 'G5', 'F5', 'E5'], 8.0, 0.25, 0.32, 0.72, 0.84),
    ...chord(['C4', 'G4'], 10, 1.8, 0.78),
    ...run(['F5', 'E5', 'D5', 'C5', 'D5', 'E5', 'F5', 'G5'], 10.0, 0.25, 0.32, 0.78, 0.82),
    ...chord(['D4', 'A4'], 12, 1.8, 0.82),
    ...run(['A5', 'B5', 'C6', 'B5', 'A5', 'G5', 'F5', 'E5'], 12.0, 0.25, 0.34, 0.80, 0.90),
    ...chord(['G4', 'D5'], 14, 1.8, 0.82),
    ...run(['F5', 'G5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5'], 14.0, 0.25, 0.34, 0.84, 0.76),
    ...chord(['F4', 'C5'], 16, 1.8, 0.80),
    ...run(['D5', 'F5', 'A5', 'C6', 'A5', 'F5', 'E5', 'G5'], 16.0, 0.25, 0.36, 0.78, 0.88),
    ...chord(['E4', 'B4'], 18, 1.8, 0.80),
    ...run(['B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5', 'D5'], 18.0, 0.25, 0.36, 0.86, 0.78),

    // Section C (beats 20..28): grand cathedral bell climax & solemn Dorian cadence
    ...chord(['D4', 'A4', 'D5'], 20, 1.8, 0.86),
    ...run(['A5', 'G5', 'A5', 'B5', 'C6', 'B5', 'A5'], 20.25, 0.25, 0.45, 0.80, 0.90),
    ...chord(['C4', 'G4', 'C5'], 22, 1.8, 0.82),
    ...run(['G5', 'F5', 'E5', 'F5', 'G5', 'A5', 'G5'], 22.25, 0.25, 0.42, 0.78, 0.84),
    ...chord(['E4', 'B4'], 24, 0.9, 0.78), ...chord(['C4', 'G4'], 25, 0.9, 0.80),
    ...chord(['D4', 'A4', 'D5', 'A5'], 26, 2.0, 0.88, 0.06),
]);

// 3. Maqam Hijaz (~20.0s at 108 BPM, 36 beats) — Qanun/Santoor virtuoso Taqsim + fiery Samai
const maqamNotes = score([
    // Section A (beats 0..12): expressive Hijaz Taqsim with rapid qanun tremolos & dramatic aug-2nd leaps
    ['D4', 0, 1.5, 0.84], ['A4', 0, 1.5, 0.70],
    ...run(['D5', 'D#5', 'F#5', 'G5', 'A5'], 0.25, 0.375, 0.45, 0.76, 0.88),
    ...run(['A5', 'A5', 'A5', 'A#5', 'A5', 'G5', 'F#5', 'D#5'], 2.25, 0.22, 0.26, 0.86, 0.78),
    ['D4', 4.0, 1.2, 0.84], ['D5', 4.0, 0.75, 0.82],
    ...run(['F#5', 'F#5', 'F#5', 'G5', 'F#5', 'D#5', 'D5', 'C5'], 5.0, 0.22, 0.26, 0.84, 0.74),
    ['D4', 7.0, 1.0, 0.84], ['A4', 7.5, 0.5, 0.72],
    ...run(['D4', 'D#4', 'F#4', 'G4', 'A4', 'A#4', 'C5', 'D5', 'D#5', 'F#5', 'G5', 'A5'], 8.0, 0.25, 0.30, 0.72, 0.94),
    ['A#5', 11.0, 0.5, 0.90], ['A5', 11.5, 0.5, 0.86],

    // Section B (beats 12..24): rhythmic Maqsum groove + cascading Hijaz arabesques
    ...Array.from({length: 6}, (_, i) => {
        const b = 12 + i * 2;
        return [
            ['D4', b, 0.45, 0.86],
            ['A4', b + 0.75, 0.35, 0.72],
            ['D4', b + 1.25, 0.4, 0.80],
        ];
    }).flat(),
    ...run(['C6', 'A#5', 'A5', 'G5', 'F#5', 'D#5', 'D5', 'C5'], 12.0, 0.25, 0.28, 0.92, 0.78),
    ...run(['D5', 'F#5', 'D#5', 'F#5', 'G5', 'A5', 'G5', 'F#5'], 14.0, 0.25, 0.28, 0.80, 0.90),
    ...run(['A5', 'A#5', 'C6', 'A#5', 'A5', 'G5', 'F#5', 'G5'], 16.0, 0.25, 0.28, 0.86, 0.94),
    ...run(['F#5', 'D#5', 'F#5', 'D#5', 'D5', 'C5', 'A#4', 'A4'], 18.0, 0.25, 0.28, 0.86, 0.74),
    ...run(['A4', 'A#4', 'C5', 'D5', 'D#5', 'F#5', 'G5', 'A5'], 20.0, 0.25, 0.28, 0.76, 0.92),
    ...run(['A#5', 'A5', 'G5', 'F#5', 'D#5', 'D5', 'D#5', 'F#5'], 22.0, 0.25, 0.28, 0.90, 0.86),

    // Section C (beats 24..36): virtuosic tremolo climax & dramatic Hijaz cadence
    ['D4', 24.0, 1.5, 0.88],
    ...run(['C6', 'C6', 'C6', 'A#5', 'A5', 'A5', 'A5', 'G5'], 24.0, 0.22, 0.26, 0.92, 0.86),
    ['A4', 26.0, 1.0, 0.78],
    ...run(['F#5', 'F#5', 'F#5', 'G5', 'F#5', 'D#5', 'D5', 'D#5'], 26.0, 0.22, 0.26, 0.90, 0.80),
    ['D4', 28.0, 1.2, 0.86],
    ...run(['F#5', 'D#5', 'D5', 'C5', 'A#4', 'A4', 'G4', 'F#4', 'D#4', 'D4'], 28.25, 0.25, 0.30, 0.88, 0.76),
    ...run(['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D5', 'F#5'], 31.0, 0.25, 0.32, 0.78, 0.92),
    ...run(['D5', 'D5', 'D5', 'D5'], 33.25, 0.2, 0.24, 0.82, 0.90),
    ...chord(['D4', 'A4', 'D5', 'F#5'], 34.25, 1.6, 0.92, 0.04),
]);

// 4. Baroque (~20.0s at 120 BPM, 40 beats) — Bach-style Two-Part Invention & Toccata in A Harmonic Minor
const baroqueNotes = score([
    // Section A (beats 0..12): crisp Bach-style broken-chord subject & two-voice counterpoint
    ...run(['A4', 'C5', 'E5', 'A5', 'G#5', 'A5', 'E5', 'C5'], 0, 0.25, 0.28, 0.82, 0.86),
    ...run(['D5', 'F5', 'A5', 'G#5', 'F5', 'E5', 'D5', 'C5'], 2, 0.25, 0.28, 0.84, 0.80),
    ...run(['B4', 'D5', 'F5', 'G#5', 'B5', 'G#5', 'E5', 'D5'], 4, 0.25, 0.28, 0.82, 0.88),
    ...run(['C5', 'E5', 'A5', 'E5', 'C5', 'A4', 'B4', 'G#4'], 6, 0.25, 0.28, 0.86, 0.80),
    // Bass counterpoint entering below
    ['A4', 0, 0.5, 0.76], ['E4', 1, 0.5, 0.74], ['F4', 2, 0.5, 0.76], ['D4', 3, 0.5, 0.74],
    ['E4', 4, 0.5, 0.78], ['G#4', 5, 0.5, 0.76], ['A4', 6, 0.5, 0.78], ['E4', 7, 0.5, 0.74],

    // Canon answer in descending Baroque circle-of-fifths sequence (beats 8..16)
    ['A4', 8, 0.45, 0.80], ['G#4', 9, 0.45, 0.78], ['G#4', 10, 0.45, 0.78], ['F4', 11, 0.45, 0.78],
    ...run(['A5', 'E5', 'C5', 'E5', 'G#5', 'E5', 'B4', 'E5'], 8, 0.25, 0.26, 0.86, 0.82),
    ...run(['F5', 'D5', 'A4', 'D5', 'E5', 'C5', 'A4', 'C5'], 10, 0.25, 0.26, 0.84, 0.80),
    ['D4', 12, 0.45, 0.80], ['C4', 13, 0.45, 0.78], ['E4', 14, 0.45, 0.82], ['A4', 15, 0.45, 0.84],
    ...run(['D5', 'B4', 'G#4', 'B4', 'C5', 'A4', 'E4', 'A4'], 12, 0.25, 0.26, 0.82, 0.78),
    ...run(['B4', 'G#4', 'E4', 'G#4', 'A4', 'C5', 'E5', 'A5'], 14, 0.25, 0.26, 0.80, 0.88),

    // Section B (beats 16..28): virtuosic Toccata diminished-7th climb & cascading sequence
    ...run(['A5', 'C6', 'B5', 'A5', 'G#5', 'F5', 'E5', 'D5'], 16, 0.25, 0.26, 0.90, 0.82),
    ['F4', 16, 0.9, 0.80], ['D4', 17, 0.9, 0.78],
    ...run(['C5', 'E5', 'A5', 'C6', 'B5', 'G#5', 'E5', 'B4'], 18, 0.25, 0.26, 0.84, 0.92),
    ['E4', 18, 0.9, 0.82], ['G#4', 19, 0.9, 0.80],
    ...run(['A5', 'E5', 'F5', 'D5', 'E5', 'C5', 'D5', 'B4'], 20, 0.25, 0.26, 0.88, 0.80),
    ['A4', 20, 0.45, 0.78], ['D4', 20.5, 0.45, 0.76], ['C4', 21, 0.45, 0.76], ['B4', 21.5, 0.45, 0.76],
    ...run(['C5', 'A4', 'B4', 'G#4', 'A4', 'E4', 'F4', 'D4'], 22, 0.25, 0.26, 0.84, 0.76),
    ['E4', 22.5, 0.45, 0.78], ['A4', 23.0, 0.45, 0.78],

    // Section C (beats 24..40): dramatic dominant pedal E4 + blazing 16th-note cadenza to C6 & grand resolution
    ...Array.from({length: 8}, (_, i) => ['E4', 24 + i, 0.45, 0.82]),
    ...run(['E4', 'G#4', 'B4', 'D5', 'F5', 'G#5', 'B5', 'D5', 'F5', 'G#5', 'B5', 'C6'], 24, 0.25, 0.26, 0.76, 0.94),
    ...run(['B5', 'A5', 'G#5', 'F5', 'E5', 'D5', 'C5', 'B4', 'A4', 'G#4', 'A4', 'B4'], 27, 0.25, 0.26, 0.92, 0.82),
    ...run(['C5', 'D5', 'E5', 'F5', 'G#5', 'A5', 'B5', 'C6'], 30, 0.25, 0.28, 0.82, 0.94),
    ['D4', 32, 0.9, 0.84], ...run(['F5', 'D5', 'B4', 'D5', 'F5', 'A5', 'G#5', 'F5'], 32, 0.25, 0.28, 0.86, 0.84),
    ['E4', 34, 0.9, 0.86], ...run(['E5', 'C5', 'A4', 'C5', 'E5', 'A5', 'G#5', 'E5'], 34, 0.25, 0.28, 0.86, 0.88),
    ['E4', 36, 0.9, 0.88], ...run(['B5', 'G#5', 'E5', 'B4', 'G#4', 'B4', 'E5', 'G#5'], 36, 0.25, 0.28, 0.90, 0.86),
    ...chord(['A4', 'C5', 'E5', 'A5'], 38.25, 1.75, 0.92, 0.04),
]);

// 5. Impressionism (~20.5s at 76 BPM, 26 beats) — Debussy "Reflets dans l'eau" shimmering whole-tone cascades
const impressionismNotes = score([
    // Section A (beats 0..8): luminous harp-like whole-tone wave ascending across both octaves
    ...chord(['C4', 'E4', 'A#4'], 0, 2.8, 0.68, 0.08),
    ...run(['C5', 'D5', 'E5', 'F#5', 'G#5', 'A#5', 'C6'], 0.75, 0.22, 1.4, 0.56, 0.74),
    ['G#5', 2.8, 1.4, 0.64], ['F#5', 3.4, 1.2, 0.60],
    ...chord(['D4', 'F#4', 'C5'], 4.2, 2.8, 0.68, 0.08),
    ...run(['A#5', 'G#5', 'F#5', 'E5', 'D5', 'C5'], 5.0, 0.28, 1.3, 0.70, 0.56),
    ['E5', 7.0, 1.2, 0.62],

    // Section B (beats 8..18): shimmering Monet water-droplet arpeggios & floating luminous bells
    ...chord(['E4', 'G#4', 'D5'], 8.0, 2.6, 0.70, 0.08),
    ...run(['E5', 'F#5', 'G#5', 'A#5', 'C6', 'A#5', 'G#5', 'F#5'], 8.5, 0.20, 1.1, 0.60, 0.76),
    ...chord(['F#4', 'A#4', 'E5'], 11.0, 2.6, 0.70, 0.08),
    ...run(['C6', 'A#5', 'G#5', 'F#5', 'E5', 'F#5', 'G#5', 'A#5'], 11.6, 0.22, 1.1, 0.74, 0.64),
    ...chord(['C4', 'G#4', 'D5'], 14.0, 2.8, 0.72, 0.08),
    ...run(['C5', 'E5', 'G#5', 'C6', 'A#5', 'F#5', 'D5', 'E5'], 14.6, 0.22, 1.2, 0.62, 0.78),
    ['A#5', 16.8, 1.4, 0.70], ['G#5', 17.4, 1.2, 0.64],

    // Section C (beats 18..26): breathtaking full-range Debussy sweep & weightless mist fade
    ...run(['C4', 'D4', 'E4', 'F#4', 'G#4', 'A#4', 'C5', 'D5', 'E5', 'F#5', 'G#5', 'A#5', 'C6'], 18.0, 0.16, 1.5, 0.54, 0.80),
    ...run(['A#5', 'G#5', 'F#5', 'E5', 'D5'], 20.6, 0.34, 1.6, 0.72, 0.58),
    ...chord(['C4', 'E4', 'F#4', 'A#4', 'D5', 'G#5'], 22.8, 3.2, 0.66, 0.12),
]);

// 6. Swing & Vibraphone (~19.7s at 128 BPM, 42 beats) — Lionel Hampton / Milt Jackson Virtuoso Jazz Solo
const swingNotes = score([
    // Walking jazz bass across 10+ bars (beats 0..40)
    ...run(['C4', 'E4', 'G4', 'A4', 'F4', 'A4', 'C5', 'A4', 'C4', 'E4', 'G4', 'A#4', 'F4', 'G4', 'G#4', 'A4'], 0, 1, 0.75, 0.76, 0.78),
    ...run(['F4', 'A4', 'C5', 'D#5', 'F4', 'A4', 'G4', 'F#4', 'C4', 'E4', 'G4', 'A4', 'D4', 'F#4', 'A4', 'C5'], 16, 1, 0.75, 0.76, 0.78),
    ...run(['G4', 'B4', 'D5', 'F5', 'F4', 'A4', 'C5', 'D#5'], 32, 1, 0.75, 0.78, 0.80),

    // Section A (beats 0..16): cheeky swung comping chords + blue-note bebop phrases
    ...chord(['E4', 'A#4', 'D5'], 0, 0.5, 0.64),
    ['D#5', 1.67, 0.33, 0.80], ['E5', 2.0, 0.67, 0.86], ['G5', 2.67, 0.67, 0.84], ['A5', 3.67, 0.33, 0.82],
    ...chord(['A4', 'D#5'], 4.0, 0.5, 0.66),
    ['F#5', 4.67, 0.33, 0.84], ['F5', 5.0, 0.67, 0.86], ['D#5', 5.67, 0.33, 0.80], ['C5', 6.0, 0.67, 0.82], ['A4', 6.67, 0.67, 0.78],
    ...chord(['E4', 'A#4'], 8.0, 0.5, 0.66),
    ['G5', 8.67, 0.33, 0.84], ['A#5', 9.0, 0.33, 0.88], ['A5', 9.67, 0.33, 0.84], ['G5', 10.0, 0.33, 0.82],
    ['F#5', 10.67, 0.33, 0.80], ['F5', 11.0, 0.33, 0.82], ['D#5', 11.67, 0.33, 0.84],
    ['E5', 12.0, 0.67, 0.88], ['G5', 12.67, 0.33, 0.82], ['C6', 13.67, 0.67, 0.90], ['A5', 14.67, 0.67, 0.84],

    // Section B (beats 16..32): virtuosic double-time vibraphone bebop flurry!
    ...run(['D#5', 'E5', 'F5', 'F#5', 'G5', 'A5', 'A#5', 'C6'], 16.0, 0.33, 0.35, 0.78, 0.92),
    ...run(['A#5', 'A5', 'G5', 'F#5', 'F5', 'D#5', 'D5', 'C5'], 19.0, 0.33, 0.35, 0.88, 0.78),
    ...chord(['E4', 'A#4', 'D5', 'G5'], 22.0, 0.6, 0.76),
    ...run(['A5', 'G5', 'F#5', 'F5', 'E5', 'G5', 'A#5', 'A5', 'G5', 'E5', 'D#5', 'C5'], 24.0, 0.33, 0.34, 0.86, 0.84),
    ['D#5', 28.67, 0.33, 0.82], ['E5', 29.0, 0.67, 0.86], ['F#5', 29.67, 0.33, 0.84],
    ['A5', 30.0, 0.67, 0.88], ['C6', 30.67, 0.67, 0.92],

    // Section C (beats 32..42): sparkling G13 -> F9 -> C6/9 showstopper finale
    ...run(['B5', 'A5', 'G5', 'F5', 'D5', 'B4', 'D5', 'F5'], 32.0, 0.33, 0.34, 0.90, 0.84),
    ...run(['A5', 'G5', 'F5', 'D#5', 'C5', 'D#5', 'F5', 'A5'], 36.0, 0.33, 0.34, 0.88, 0.86),
    ...chord(['C4', 'E4', 'A4', 'D5', 'G5', 'C6'], 39.67, 2.2, 0.88, 0.05),
]);

// 7. Minimalism (~20.9s at 138 BPM, 48 beats) — Steve Reich / Philip Glass interlocking Phasing engine
const minimalismNotes = score([
    // 12 cycles of 4 beats (0..48): Voice A plays crisp 16th/8th motor; Voice B drifts in phase & harmony shifts!
    ...Array.from({length: 12}, (_, cycle) => {
        const b = cycle * 4;
        // Harmonic progression: F Lydian (0-3) -> Dmin9 (4-6) -> G9sus (7-9) -> Fmaj9 climax (10-11)
        const voiceA = cycle < 4
            ? ['F4', 'A4', 'C5', 'E5', 'C5', 'A4', 'G4', 'B4']
            : cycle < 7
                ? ['D4', 'F4', 'A4', 'C5', 'E5', 'C5', 'A4', 'F4']
                : cycle < 10
                    ? ['G4', 'A4', 'C5', 'D5', 'F5', 'D5', 'C5', 'A4']
                    : ['F4', 'A4', 'C5', 'E5', 'G5', 'E5', 'C5', 'A4'];
        const voiceB = cycle < 4
            ? ['F5', 'A5', 'C6', 'G5', 'E5', 'C5', 'D5', 'G5']
            : cycle < 7
                ? ['A5', 'F5', 'E5', 'C5', 'A5', 'G5', 'E5', 'D5']
                : cycle < 10
                    ? ['G5', 'F5', 'D5', 'C6', 'A5', 'G5', 'F5', 'D5']
                    : ['C6', 'A5', 'G5', 'E5', 'C6', 'B5', 'A5', 'G5'];
        // Smooth Reich phase drift: 0 -> +0.125 -> +0.25 -> +0.375 -> locks back at +0.25 -> 0
        const driftTable = [0, 0, 0.125, 0.125, 0.25, 0.25, 0.375, 0.25, 0.25, 0.125, 0.125, 0];
        const drift = driftTable[cycle];
        const dyn = 0.72 + (cycle / 11) * 0.16;

        const out = [];
        for (let i = 0; i < 8; i++) {
            const beatA = +(b + i * 0.5).toFixed(4);
            const beatB = +(b + i * 0.5 + drift).toFixed(4);
            out.push([voiceA[i], beatA, 0.36, +(dyn).toFixed(3)]);
            if (beatB < 48) {
                out.push([voiceB[i], beatB, 0.36, +(dyn - 0.08).toFixed(3)]);
            }
        }
        return out;
    }).flat(),
]);

// 8. Future 2080 (~20.9s at 92 BPM, 32 beats) — Virtuosic Cosmic Duet (Xylophone + Metallophone)
const futureNotes = score([
    // Section A (beats 0..10): shimmering Lydian metallophone clouds + sparkling 3-against-4 xylophone lattice
    ...chord(['C4', 'G4', 'B4', 'F#5'], 0, 3.8, 0.70, 0.08, 'metallophone'),
    ...run(['E5', 'G5', 'F#5', 'B5', 'G5', 'E5', 'D5', 'F#5', 'A5', 'C6'], 0.25, 0.375, 0.42, 0.64, 0.80, 'xylophone'),
    ...chord(['D4', 'A4', 'F#5'], 4.2, 3.6, 0.72, 0.08, 'metallophone'),
    ...run(['B5', 'A5', 'F#5', 'D5', 'E5', 'G5', 'B5', 'A5', 'F#5', 'E5'], 4.5, 0.375, 0.42, 0.78, 0.66, 'xylophone'),
    ...chord(['E4', 'B4', 'G5'], 8.2, 2.8, 0.72, 0.08, 'metallophone'),

    // Section B (beats 10..22): soaring duet weaving SIGNATURE_MOTIF (C5 -> G4 -> A4 -> E5) through interlocking cascades
    ['C5', 10.0, 2.2, 0.82, 'metallophone'], ['G4', 11.0, 2.0, 0.76, 'metallophone'],
    ['A4', 12.0, 2.0, 0.80, 'metallophone'], ['E5', 13.0, 2.6, 0.86, 'metallophone'],
    ...run(['C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6', 'B5', 'G5', 'F#5', 'E5'], 10.25, 0.25, 0.34, 0.66, 0.84, 'xylophone'),
    ...chord(['F#4', 'A4', 'C5', 'E5'], 14.0, 3.4, 0.74, 0.07, 'metallophone'),
    ...run(['C6', 'B5', 'A5', 'G5', 'F#5', 'E5', 'D5', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6'], 14.25, 0.25, 0.36, 0.84, 0.88, 'xylophone'),
    ...chord(['G4', 'B4', 'D5', 'F#5'], 18.0, 3.8, 0.76, 0.08, 'metallophone'),
    ...run(['A5', 'F#5', 'D5', 'E5', 'G5', 'B5', 'C6', 'B5', 'G5', 'F#5', 'D5', 'E5'], 18.5, 0.28, 0.40, 0.80, 0.72, 'xylophone'),

    // Section C (beats 22..32): celestial duet waterfall resolving into an open cosmic horizon
    ...chord(['C4', 'G4', 'E5', 'B5'], 22.0, 4.0, 0.78, 0.10, 'metallophone'),
    ...run(['C6', 'B5', 'G5', 'F#5', 'E5', 'D5', 'C5', 'B4', 'G4', 'F#4', 'E4', 'D4'], 22.5, 0.28, 0.45, 0.82, 0.62, 'xylophone'),
    ...run(['C4', 'E4', 'G4', 'B4', 'D5', 'F#5', 'A5', 'C6'], 26.25, 0.25, 1.4, 0.64, 0.84, 'metallophone'),
    ...run(['B5', 'G5', 'E5', 'D5', 'C5'], 28.5, 0.35, 0.55, 0.72, 0.56, 'xylophone'),
    ...chord(['C4', 'G4', 'D5', 'E5', 'B5'], 29.5, 2.5, 0.76, 0.08, 'metallophone'),
]);

export const ERAS = [
    {
        id: 'prehistoric',
        yearLabel: 'לפני 5,000+ שנה',
        title: 'פולחן ומקצב',
        tagline: 'עץ, מים ומדורה ראשונה',
        musicalSecret: 'סולם פנטטוני טהור עם מקצב 3+3+2 ורצפי מרימבה סוחפים — אי אפשר לנגן בו "טעות".',

        instrument: 'xylophone',
        bpm: 112,
        timeSignature: [4, 4],
        rootNote: 'C4',
        scale: ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'],
        loopBeats: 36,
        notes: prehistoricNotes,

        audioProfile: {
            roomSend: 0.25,
            roomDecay: 0.9,
            brightness: 0.58,
            vibrato: {depth: 0, rate: 0},
            swing: 0,
        },
        visualProfile: {
            suggestedWorld: 'bamboo',
            atmosphereTint: '#f2cfa3',
            reflectionLayer: 'campfire-petroglyphs',
            reflectionOpacity: 0.30,
            rippleReveal: 0.85,
            rippleColor: '#f5b864',
            rippleSpeed: 0.95,
        },
        highlightMode: 'subtle',
        accentColor: '#e09a4f',
    },

    {
        id: 'medieval',
        yearLabel: '1200',
        title: 'ימי הביניים',
        tagline: 'קתדרלת אבן על המים',
        musicalSecret: 'אורגנום במודוס דורי שמתפתח לריקוד טרובדורים (Estampie) — קווינטות חלולות עם פעמונים מהירים מעל.',

        instrument: 'metallophone',
        bpm: 84,
        timeSignature: [4, 4],
        rootNote: 'D4',
        scale: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'],
        loopBeats: 28,
        notes: medievalNotes,

        audioProfile: {
            roomSend: 0.88,
            roomDecay: 3.4,
            brightness: 0.62,
            vibrato: {depth: 0, rate: 0},
            swing: 0,
        },
        visualProfile: {
            suggestedWorld: 'alpine',
            atmosphereTint: '#b8c4e8',
            reflectionLayer: 'stained-glass',
            reflectionOpacity: 0.34,
            rippleReveal: 0.90,
            rippleColor: '#9b8ce8',
            rippleSpeed: 0.55,
        },
        highlightMode: 'subtle',
        accentColor: '#8d7fd9',
    },

    {
        id: 'maqam',
        yearLabel: '1400',
        title: 'תור הזהב · מקאם',
        tagline: 'פנסים וערבסקות בשקיעה',
        musicalSecret: 'תקסים וסמאעי במקאם חג׳אז: דילוגי סקונדה מוגדלת (רה# → פה#) וטרמולו וירטואוזי בסגנון קאנון.',

        instrument: 'xylophone',
        bpm: 108,
        timeSignature: [4, 4],
        rootNote: 'D4',
        scale: ['D4', 'D#4', 'F#4', 'G4', 'A4', 'A#4', 'C5', 'D5', 'D#5', 'F#5', 'G5', 'A5', 'A#5', 'C6'],
        loopBeats: 36,
        notes: maqamNotes,

        audioProfile: {
            roomSend: 0.48,
            roomDecay: 1.6,
            brightness: 0.74,
            vibrato: {depth: 0, rate: 0},
            swing: 0,
        },
        visualProfile: {
            suggestedWorld: 'sunset',
            atmosphereTint: '#f5be8a',
            reflectionLayer: 'arabesque-lanterns',
            reflectionOpacity: 0.34,
            rippleReveal: 0.88,
            rippleColor: '#f2a65a',
            rippleSpeed: 0.85,
        },
        highlightMode: 'glow',
        accentColor: '#e88b3d',
    },

    {
        id: 'baroque',
        yearLabel: '1720',
        title: 'הבארוק',
        tagline: 'מכונת שעון רוקדת של קולות',
        musicalSecret: 'אינוונציה וטוקטה דו-קולית בהשראת באך: ארפג׳יים מהירים בחלקי 16, קאונטרפונקט חד וקדנצה דרמטית.',

        instrument: 'xylophone',
        bpm: 120,
        timeSignature: [4, 4],
        rootNote: 'A4',
        scale: ['C4', 'D4', 'E4', 'F4', 'G#4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G#5', 'A5', 'B5', 'C6'],
        loopBeats: 40,
        notes: baroqueNotes,

        audioProfile: {
            roomSend: 0.22,
            roomDecay: 0.8,
            brightness: 0.84,
            vibrato: {depth: 0, rate: 0},
            swing: 0,
        },
        visualProfile: {
            suggestedWorld: 'bamboo',
            atmosphereTint: '#f2e8cf',
            reflectionLayer: 'palace-gardens',
            reflectionOpacity: 0.30,
            rippleReveal: 0.82,
            rippleColor: '#d9c27e',
            rippleSpeed: 1.05,
        },
        highlightMode: 'subtle',
        accentColor: '#c9a959',
    },

    {
        id: 'impressionism',
        yearLabel: '1895',
        title: 'אימפרסיוניזם',
        tagline: 'ערפל וצבע על המים',
        musicalSecret: 'בהשראת "השתקפויות במים" של דביסי: מפלים של סולם טונים שלמים (Whole-tone) שנמסים בלי מתח ובלי סוף חד.',

        instrument: 'metallophone',
        bpm: 76,
        timeSignature: [4, 4],
        rootNote: 'C4',
        scale: ['C4', 'D4', 'E4', 'F#4', 'G#4', 'A#4', 'C5', 'D5', 'E5', 'F#5', 'G#5', 'A#5', 'C6'],
        loopBeats: 26,
        notes: impressionismNotes,

        audioProfile: {
            roomSend: 0.78,
            roomDecay: 2.9,
            brightness: 0.66,
            vibrato: {depth: 0, rate: 0},
            swing: 0,
        },
        visualProfile: {
            suggestedWorld: 'alpine',
            atmosphereTint: '#d7e6f5',
            reflectionLayer: 'water-lilies',
            reflectionOpacity: 0.34,
            rippleReveal: 0.88,
            rippleColor: '#a8d0f0',
            rippleSpeed: 0.48,
        },
        highlightMode: 'subtle',
        accentColor: '#7ca7d9',
    },

    {
        id: 'swing',
        yearLabel: '1935',
        title: 'סווינג וויברפון',
        tagline: 'לילה חם בעיר המוארת',
        musicalSecret: 'סולו ויברפון וירטואוזי עם ויברטו, בס צועד, אקורדי 9 ו־13, ומעברי ביבופ כרומטיים חצופים.',

        instrument: 'metallophone',
        bpm: 128,
        timeSignature: [4, 4],
        rootNote: 'C4',
        scale: ['C4', 'D4', 'D#4', 'E4', 'F4', 'F#4', 'G4', 'A4', 'A#4', 'C5', 'D5', 'D#5', 'E5', 'F5', 'F#5', 'G5', 'A5', 'A#5', 'C6'],
        loopBeats: 42,
        notes: swingNotes,

        audioProfile: {
            roomSend: 0.45,
            roomDecay: 1.5,
            brightness: 0.76,
            vibrato: {depth: 0.28, rate: 5.4},
            swing: 0.33,
        },
        visualProfile: {
            suggestedWorld: 'sunset',
            atmosphereTint: '#f2b880',
            reflectionLayer: 'city-neon',
            reflectionOpacity: 0.36,
            rippleReveal: 0.90,
            rippleColor: '#f5a962',
            rippleSpeed: 0.88,
        },
        highlightMode: 'glow',
        accentColor: '#e8984f',
    },

    {
        id: 'minimalism',
        yearLabel: '1972',
        title: 'מינימליזם',
        tagline: 'קליידוסקופ של פאזה ותבניות',
        musicalSecret: 'בהשראת סטיב רייך ופיליפ גלאס: מנוע בלתי פוסק של שני קולות שנסחפים בפאזה ומחליפים צבע הרמוני מתחת לרגליים.',

        instrument: 'xylophone',
        bpm: 138,
        timeSignature: [4, 4],
        rootNote: 'F4',
        scale: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'],
        loopBeats: 48,
        notes: minimalismNotes,

        audioProfile: {
            roomSend: 0.30,
            roomDecay: 1.1,
            brightness: 0.88,
            vibrato: {depth: 0, rate: 0},
            swing: 0,
        },
        visualProfile: {
            suggestedWorld: 'sakura',
            atmosphereTint: '#f5dce6',
            reflectionLayer: 'geometric-rings',
            reflectionOpacity: 0.32,
            rippleReveal: 0.85,
            rippleColor: '#f29bc0',
            rippleSpeed: 1.15,
        },
        highlightMode: 'subtle',
        accentColor: '#e07ca7',
    },

    {
        id: 'future',
        yearLabel: '2080',
        title: 'ניאו-אמביינט',
        tagline: 'דיאלוג בין עץ, מתכת ואור',
        musicalSecret: 'דואט וירטואוזי בסולם לידי (פה# זוהר): מפלי קסילופון פוליריתמיים השוזרים את מוטיב החתימה בתוך ענני מטלופון.',

        instrument: 'duet',
        bpm: 92,
        timeSignature: [4, 4],
        rootNote: 'C4',
        scale: ['C4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6'],
        loopBeats: 32,
        notes: futureNotes,

        audioProfile: {
            roomSend: 0.84,
            roomDecay: 3.2,
            brightness: 0.80,
            vibrato: {depth: 0.14, rate: 3.6},
            swing: 0,
        },
        visualProfile: {
            suggestedWorld: 'sakura',
            atmosphereTint: '#c8f0eb',
            reflectionLayer: 'aurora-glow',
            reflectionOpacity: 0.36,
            rippleReveal: 0.92,
            rippleColor: '#7be3d6',
            rippleSpeed: 0.62,
        },
        highlightMode: 'glow',
        accentColor: '#5bc9bd',
    },
];

export const ERAS_BY_ID = new Map(ERAS.map(era => [era.id, era]));

export function getEra(id) {
    return ERAS_BY_ID.get(id) ?? null;
}
