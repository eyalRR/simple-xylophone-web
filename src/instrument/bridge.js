// The floating path: 25 rigid planks on moving water. Each has three motions, its height, its tilt
// along its own length and its pitch away from the player. The water carries it, the ropes pull:
//
//   y'' = w^2 (water - y) - 2 damping w y' + w^2 tension * (pull of the ropes at its ends)
//
// The slopes follow the same law, each with the plank's own inertia. All 75 are solved together.
import {waterUnder} from '../worlds/swell.js';

export const FLOAT = {
    sway: 2,      // the size of the open waves under the bridge, drawn and felt: 0 is still
    tension: 2,   // how firmly the ropes hold neighbouring ends together: 0 is loose planks
    period: 1.1,  // seconds of the natural swing, which sets how heavy a plank feels
    damping: 1,   // 1 settles without a swing, less than 1 is springy
};
const PRESS = .022;     // how deep a strike pushes its plank
const ROPES = .4;       // where the two ropes hold a plank, as a share of its length

export function createBridge(notes, float = FLOAT) {
    const naturals = notes.map((note, index) => ({...note, index})).filter(note => !note.isSharp);
    const planks = notes.map(() => ({heave: 0, tilt: 0, pitch: 0}));
    const size = notes.length * 3;
    const state = new Float64Array(size), speed = new Float64Array(size), pull = new Float64Array(size);
    let ropes = [], inertia, laid, last = null;

    // Each rope compares the height of two points: [unknown, share] for both of its ends.
    function lay(spots) {
        laid = spots;
        const point = (index, along, across) => [[index * 3, 1], [index * 3 + 1, along * spots[index].length],
            [index * 3 + 2, across * spots[index].width]];
        const rope = (from, to, strength) =>
            ropes.push({strength, ends: [...from, ...to.map(([i, share]) => [i, -share])]});
        ropes = [];
        for (let i = 1; i < naturals.length; i++) for (const side of [-ROPES, ROPES]) {
            rope(point(naturals[i - 1].index, side, .5), point(naturals[i].index, side, -.5), .5);
        }
        notes.forEach((note, index) => {
            if (!note.isSharp) return;
            for (const natural of naturals) if (Math.abs(natural.posIndex - note.posIndex) < 1) {
                const near = natural.posIndex < note.posIndex;
                rope(point(index, .49, near ? -.5 : .5), point(natural.index, -ROPES, near ? .5 : -.5), .25);
            }
        });
        inertia = spots.flatMap(({length, width}) => [1, length ** 2 / 12, width ** 2 / 12]);
    }

    // One implicit step, which stays stable for any length. Conjugate gradients, scaled by the diagonal.
    function solve(dt, much, time, strikes) {
        const w = 2 * Math.PI / float.period, k = w * w * dt * dt, c = 2 * float.damping * w * dt;
        laid.forEach((spot, i) => {
            const {heave, tilt, pitch} = waterUnder(spot, much, time, strikes);
            pull.set([heave, tilt, pitch], i * 3);
        });
        const own = inertia.map(m => m * (1 + c + k));
        const diagonal = own.slice();
        for (const {strength, ends} of ropes) for (const [i, share] of ends) diagonal[i] += k * float.tension * strength * share * share;
        const apply = value => {
            const out = value.map((v, i) => v * own[i]);
            for (const {strength, ends} of ropes) {
                let gap = 0;
                for (const [i, share] of ends) gap += share * value[i];
                gap *= k * float.tension * strength;
                for (const [i, share] of ends) out[i] += share * gap;
            }
            return out;
        };
        const before = state.slice(), now = apply(state);
        const rest = state.map((v, i) => inertia[i] * (v * (1 + c) + speed[i] * dt + k * pull[i]) - now[i]);
        let step = rest.map((v, i) => v / diagonal[i]), size2 = rest.reduce((sum, v, i) => sum + v * step[i], 0);
        for (let round = 0; round < 80 && size2 > 1e-16; round++) {
            const moved = apply(step), a = size2 / step.reduce((sum, v, i) => sum + v * moved[i], 0);
            let next = 0;
            for (let i = 0; i < size; i++) {
                state[i] += a * step[i];
                rest[i] -= a * moved[i];
                next += rest[i] * rest[i] / diagonal[i];
            }
            step = step.map((v, i) => rest[i] / diagonal[i] + next / size2 * v);
            size2 = next;
        }
        for (let i = 0; i < size; i++) speed[i] = (state[i] - before[i]) / dt;
    }

    return {
        planks,
        // The size of the open waves under the bridge, for the water that is drawn.
        much: amount => [1 + (float.sway - 1) * amount, float.sway * amount],
        // `spots` are the places of the planks, and `time` is the water's own clock.
        float(spots, time, much, strikes) {
            if (time === last && laid === spots) return;
            const first = last === null;
            if (laid !== spots) lay(spots);
            // Start at rest on the water, not with a fall onto it.
            solve(first ? 1000 : Math.min(.1, Math.max(.001, time - last)), much, time, strikes);
            if (first) speed.fill(0);
            last = time;
            planks.forEach((plank, i) => {
                [plank.heave, plank.tilt, plank.pitch] = state.subarray(i * 3, i * 3 + 3);
            });
        },
        // A strike pushes its plank down where it lands, from -.5 to .5 along the plank.
        press(index, along = 0) {
            const push = PRESS * Math.E * 2 * Math.PI / float.period;
            speed[index * 3] -= push;
            if (laid) speed[index * 3 + 1] -= push * along * 2 / laid[index].length;
        },
    };
}
