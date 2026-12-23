import test from 'node:test';
import assert from 'node:assert/strict';
import {createBridge, FLOAT} from '../../src/instrument/bridge.js';
import {layPath} from '../../src/instrument/path.js';
import {NOTES as notes} from '../../src/instrument/notes.js';
import {openWater, openWaterSource, ringsAt, waterUnder} from '../../src/worlds/swell.js';
import {EYE, screenAt} from '../../src/worlds/framing.js';
import {fragment} from '../../src/worlds/water-shader.js';

const phones = [[320, 454], [360, 640], [412, 672], [430, 932]].map(([width, height]) => ({width, height, horizon: .23}));
const run = (view, float, seconds, each, strikes = []) => {
    const spots = layPath(view, {floor: .96}), bridge = createBridge(notes, float), much = bridge.much(1);
    for (let i = 0; i <= seconds * 30; i++) {
        bridge.float(spots, i / 30, much, strikes);
        each(bridge.planks, i / 30, spots, bridge, much);
    }
};
const naturals = notes.map((note, index) => ({note, index})).filter(({note}) => !note.isSharp);
// The height of a point of a plank, given as shares of its length and width.
const at = (plank, spot, u, v) => plank.heave + u * spot.length * plank.tilt + v * spot.width * plank.pitch;
const under = (spot, u, v) => [spot.x + u * spot.length * spot.along.x + v * spot.width * spot.along.z,
    spot.z + u * spot.length * spot.along.z - v * spot.width * spot.along.x];
// How thick a bar is drawn at its distance.
const tall = spot => .42 * (1 + .035 * (EYE[2] - spot.z));

test('the drawn water and the water the bars feel have the same height', () => {
    assert(fragment.includes(openWaterSource));
    const drawn = new Function('p', 'much', 'time', 'vec2', 'vec3', 'dot', 'length', 'pow', 'exp', 'max', 'sin', 'log',
        openWaterSource.slice(openWaterSource.indexOf('{')).replace(/float (?=\w+ =)/g, 'let ')
            .replaceAll('much.x', 'much[0]').replaceAll('much.y', 'much[1]')
            .replaceAll('p.x', 'p[0]').replaceAll('p.y', 'p[1]').slice(1, -1));
    for (let i = 0; i < 200; i++) {
        const x = Math.sin(i) * 6, z = -2 - i * .18, time = i * 1.7, much = i % 2 ? [1, 1] : [.6, 0];
        const value = drawn([x, z], much, time, (...v) => v, (...v) => v, (a, b) => a[0] * b[0] + a[1] * b[1],
            v => Math.hypot(...v), Math.pow, Math.exp, Math.max, Math.sin, Math.log);
        assert(Math.abs(value - openWater(x, z, much, time)) < 2e-4);
    }
});

test('a plank feels the mean height and slopes of all the water under it', () => {
    const spot = {x: .3, z: -4, along: {x: .8, z: .6}, length: 1.4, width: .5}, much = [1, 1];
    const strikes = [[1.6, -5, 5, 1]];
    let mean = 0, tilt = 0, pitch = 0, uu = 0, vv = 0;
    for (let i = 0; i < 60; i++) for (let j = 0; j < 40; j++) {
        const u = (i + .5) / 60 - .5, v = (j + .5) / 40 - .5;
        const level = openWater(...under(spot, u, v), much, 7);
        mean += level / 2400;
        tilt += level * u; pitch += level * v; uu += u * u; vv += v * v;
    }
    const felt = waterUnder(spot, much, 7);
    assert(Math.abs(felt.heave - mean) < 1e-4);
    assert(Math.abs(felt.tilt - tilt / uu / spot.length) < 1e-3);
    assert(Math.abs(felt.pitch - pitch / vv / spot.width) < 1e-3);
    const struck = waterUnder(spot, much, 7, strikes).heave - felt.heave;
    assert(Math.abs(struck) > 1e-4 && Math.abs(struck) <= .012);
    // Its own strike moves a plank through the mallet, not through the ring it leaves.
    assert.equal(waterUnder(spot, much, 7, [[.3, -4, 5, 1]]).heave, felt.heave);
    assert.equal(ringsAt(0, 0, 4, [[0, 0, 5, 1]]), 0);
});

test('every bar moves with the water that is seen around it, and stays in it', () => {
    for (const view of phones) {
        const bar = notes.map(() => []), water = notes.map(() => []);
        run(view, FLOAT, 60, (planks, time, spots, bridge, much) => {
            if (time < 5) return;
            planks.forEach((plank, i) => {
                bar[i].push(plank.heave);
                water[i].push(waterUnder(spots[i], much, time).heave);
                // A crest may wash a little over a corner, at .124 of the thickness. No bar leaves the water.
                for (const u of [-.5, .5]) for (const v of [-.5, .5]) {
                    const line = openWater(...under(spots[i], u, v), much, time) - at(plank, spots[i], u, v);
                    assert(line < .19 * tall(spots[i]) && line > -.2 * tall(spots[i]), `${notes[i].id} leaves its waterline`);
                }
            });
            naturals.slice(1).forEach(({index}, i) => {
                const near = naturals[i].index;
                const gap = at(planks[near], spots[near], 0, .5) - at(planks[index], spots[index], 0, -.5);
                assert(Math.abs(gap) < .05 * tall(spots[index]), notes[index].id + ' parts from its neighbour');
            });
        });
        const spots = layPath(view, {floor: .96});
        notes.forEach((note, i) => {
            const [a, b] = [bar[i], water[i]].map(list => {
                const mean = list.reduce((sum, v) => sum + v, 0) / list.length;
                return list.map(v => v - mean);
            });
            const dot = (p, q) => p.reduce((sum, v, k) => sum + v * q[k], 0);
            assert(dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b)) > .88, note.id + ' does not follow the water');
            const range = (Math.max(...a) - Math.min(...a)) * screenAt(spots[i].x, 0, spots[i].z, view).unit / view.height;
            assert(range > .0015 && range < .03, `${note.id} moves ${range} of the screen`);
        });
    }
});

test('one number sets the size of the waves, drawn and felt', () => {
    assert.deepEqual(createBridge(notes, {...FLOAT, sway: .5}).much(1), [.5, .5]);
    assert.deepEqual(createBridge(notes, {...FLOAT, sway: .5}).much(0), [1, 0]);
    run(phones[2], {...FLOAT, sway: 0}, 5, planks => {
        for (const {heave, tilt, pitch} of planks) assert(Math.abs(heave) + Math.abs(tilt) + Math.abs(pitch) < 1e-9);
    });
});

test('a struck plank dips where it is touched, pulls its neighbours, and settles without a swing', () => {
    const index = notes.findIndex(note => note.id === 'F4'), next = notes.findIndex(note => note.id === 'G4');
    let dip = 0, pulled = 0, over = 0, lean = 0, final;
    run(phones[2], {...FLOAT, sway: 0}, 6, (planks, time, spots, bridge) => {
        if (time === 0) bridge.press(index, .4);
        dip = Math.min(dip, planks[index].heave);
        lean = Math.min(lean, planks[index].tilt);
        pulled = Math.min(pulled, planks[next].heave);
        over = Math.max(over, planks[index].heave);
        final = planks[index].heave;
    });
    assert(dip < -.01 && dip > -.03, `dip ${dip}`);
    assert(lean < -.005);
    assert(pulled < dip * .05 && pulled > dip * .6);
    assert(over < -dip * .02 && Math.abs(final) < 1e-4);
});
