// Measures how loud the surf recording is over time, so the drawn sea can follow it.
// Run it again after changing assets/audio/waves.mp3. It needs ffmpeg.
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {root} from './bundle.mjs';

const RATE = 8000, STEP = .1;
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', join(root, 'assets/audio/waves.mp3'),
    '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], {maxBuffer: 1 << 26});
const samples = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const size = RATE * STEP, count = Math.floor(samples.length / size);
const wrap = i => (i % count + count) % count;

const loudness = Array.from({length: count}, (_, i) => {
    let sum = 0;
    for (let j = i * size; j < (i + 1) * size; j++) sum += samples[j] ** 2;
    return 10 * Math.log10(sum / size + 1e-9);
});
// The track loops, so every window wraps around its end.
function smooth(values, seconds) {
    const reach = Math.ceil(seconds * 3 / STEP);
    return values.map((_, i) => {
        let sum = 0, weight = 0;
        for (let j = -reach; j <= reach; j++) {
            const w = Math.exp(-.5 * (j * STEP / seconds) ** 2);
            sum += w * values[wrap(i + j)];
            weight += w;
        }
        return sum / weight;
    });
}
const level = smooth(loudness, .45);
const sorted = [...level].sort((a, b) => a - b);
const low = sorted[Math.floor(count * .1)], high = sorted[Math.floor(count * .97)];
const swell = level.map(v => Math.max(0, Math.min(1, (v - low) / (high - low))));
// Water runs up with the sound and drains away more slowly than the sound fades.
let held = 0;
const drained = [];
for (let i = -count; i < count; i++) {
    held = Math.max(swell[wrap(i)], held * Math.exp(-STEP / 1.5));
    if (i >= 0) drained.push(held);
}
const run = smooth(drained, .18);
const crests = level.flatMap((v, i) => {
    for (let j = -12; j <= 12; j++) if (level[wrap(i + j)] > v) return [];
    return [Number((i * STEP).toFixed(1))];
});
const packed = run.filter((_, i) => i % 2 === 0).map(v => Math.round(v * 35).toString(36)).join('');
await writeFile(join(root, 'src/worlds/surf-data.js'), `// Written by scripts/measure-surf.mjs from assets/audio/waves.mp3.
export const seconds = ${count * STEP};
// How far the water runs up the sand, five times a second, as base 36 digits.
export const run = '${packed}';
// When each wave is at its loudest.
export const crests = [${crests.join(', ')}];
`);
console.log(crests.length + ' waves in ' + count * STEP + ' seconds');
