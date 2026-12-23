// The floating path as a chain of heavy planks. For the height y of each plank:
//
//   y'' = w^2 (sway * water - y) - 2 damping w y' + w^2 tension * sum(neighbour - y)
//
// The same equation holds for its tilt. The planks are heavy, so they follow the slow swell and
// ignore the ripples. With damping at 1 they return to rest without ever swinging past it.
import {swellUnder} from '../worlds/swell.js';

export const FLOAT = {
    sway: .7,     // how much of the water's height the bridge takes: 0 is still, 1 is all of it
    tension: 6,   // how firmly a plank follows its neighbours: 0 is loose planks
    period: 2.4,  // seconds of the natural swing, which sets how heavy a plank feels
    damping: 1,   // 1 settles without a swing, less than 1 is springy
};
const PRESS = .012;  // how deep a strike pushes its plank

export function createBridge(notes, float = FLOAT) {
    const naturals = notes.map((note, index) => ({...note, index})).filter(note => !note.isSharp);
    // Each natural is tied to the next, and each accidental to the two that it stands between.
    const ties = notes.map(() => []);
    const tie = (a, b, pull) => { ties[a].push([b, pull]); ties[b].push([a, pull]); };
    naturals.slice(1).forEach((far, i) => tie(naturals[i].index, far.index, 1));
    notes.forEach((note, index) => {
        if (note.isSharp) for (const natural of naturals) {
            if (Math.abs(natural.posIndex - note.posIndex) < 1) tie(index, natural.index, .5);
        }
    });
    const planks = notes.map(() => ({heave: 0, tilt: 0, rise: 0, turn: 0}));
    const water = notes.map(() => ({heave: 0, tilt: 0}));
    let last = null;

    // One implicit step, which stays stable for any step length.
    function solve(value, speed, dt) {
        const w = 2 * Math.PI / float.period, k = w * w * dt * dt, c = 2 * float.damping * w * dt;
        const pull = planks.map((plank, i) =>
            plank[value] * (1 + c) + plank[speed] * dt + k * float.sway * water[i][value]);
        const before = planks.map(plank => plank[value]);
        for (let round = 0; round < 60; round++) {
            let change = 0;
            planks.forEach((plank, i) => {
                let sum = pull[i], weight = 1 + c + k;
                for (const [j, strength] of ties[i]) {
                    sum += k * float.tension * strength * planks[j][value];
                    weight += k * float.tension * strength;
                }
                change = Math.max(change, Math.abs(sum / weight - plank[value]));
                plank[value] = sum / weight;
            });
            if (change < 1e-6) break;
        }
        planks.forEach((plank, i) => { plank[speed] = (plank[value] - before[i]) / dt; });
    }

    return {
        planks,
        // `spots` are the places of the planks on the water, and `time` is the water's own clock.
        float(spots, time) {
            if (time === last) return;
            const first = last === null;
            // Start at rest on the water, not with a fall onto it.
            const dt = first ? 1000 : Math.min(.1, Math.max(.001, time - last));
            last = time;
            spots.forEach((spot, i) => Object.assign(water[i], swellUnder(spot, time)));
            for (const [value, speed] of [['heave', 'rise'], ['tilt', 'turn']]) {
                solve(value, speed, dt);
                if (first) for (const plank of planks) plank[speed] = 0;
            }
        },
        // A strike pushes its plank down, and the ties pass the push along the bridge.
        press(index) {
            planks[index].rise -= PRESS * Math.E * 2 * Math.PI / float.period * Math.sqrt(1 + 2 * float.tension);
        },
    };
}
