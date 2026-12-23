import {crests, run, seconds} from './surf-data.js';

// The sea keeps the time of its recording: a wave reaches the sand when it is heard.
export const DURATION = seconds;
const STEPS = run.length;
const levels = Float32Array.from(run, digit => parseInt(digit, 36) / 35);
const wrap = time => (time % DURATION + DURATION) % DURATION;

// How far up the sand the water stands, from 0 to 1.
export function runup(time) {
    const at = wrap(time) / DURATION * STEPS, i = Math.floor(at), f = at - i;
    return levels[i % STEPS] * (1 - f) + levels[(i + 1) % STEPS] * f;
}

// Counts the waves. It passes a whole number as each one arrives, and never jumps.
export function waveCount(time) {
    const turns = Math.floor(time / DURATION), at = wrap(time);
    let next = crests.findIndex(crest => crest > at);
    if (next < 0) next = crests.length;
    const from = next ? crests[next - 1] : crests.at(-1) - DURATION;
    const to = next < crests.length ? crests[next] : crests[0] + DURATION;
    return turns * crests.length + next + (at - from) / (to - from);
}

// The picture's own clock. It follows the recording while there is one. A small gap closes by
// running a little faster or slower, and across a large one the waves settle first.
export function createTide(start = 0) {
    let time = start, strength = 1;
    return {
        advance(dt, heard = null) {
            let gap = heard === null ? 0 : wrap(heard - time - dt);
            if (gap > DURATION / 2) gap -= DURATION;
            const lost = Math.abs(gap) > 2.5;
            strength = Math.max(0, Math.min(1, strength + (lost ? -dt : dt) / 1.2));
            if (lost && !strength) time = heard;
            else time += dt * (1 + (lost ? 0 : Math.max(-.4, Math.min(.4, gap * 1.5))));
            time = wrap(time);
        },
        time: () => time,
        strength: () => strength,
    };
}
