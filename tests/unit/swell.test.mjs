import test from 'node:test';
import assert from 'node:assert/strict';
import {createBridge, FLOAT} from '../../src/instrument/bridge.js';
import {layPath} from '../../src/instrument/path.js';
import {NOTES as notes} from '../../src/instrument/notes.js';
import {SWELL, swellSource, swellUnder} from '../../src/worlds/swell.js';
import {fragment} from '../../src/worlds/water-shader.js';

const spots = layPath({width: 412, height: 672, horizon: .23}, {floor: .96});
const height = SWELL.reduce((sum, [part]) => sum + part, 0);
const run = (float, seconds, each, start = 0) => {
    const bridge = createBridge(notes, float);
    for (let i = 0; i <= seconds * 30; i++) {
        bridge.float(spots, start + i / 30);
        each(bridge.planks, i / 30, bridge);
    }
};

test('the drawn water and the floating bars share one swell', () => {
    assert(fragment.includes(swellSource));
    assert.equal(swellSource.match(/sin\(/g).length, SWELL.length);
});

test('a plank feels the mean height and slope of the water under it', () => {
    const spot = {x: .3, z: -2, along: {x: .8, z: .6}, length: 1.4, width: .3};
    let mean = 0, slope = 0, spread = 0;
    const n = 200;
    for (let i = 0; i < n; i++) for (let j = 0; j < 40; j++) {
        const s = ((i + .5) / n - .5) * spot.length, t = ((j + .5) / 40 - .5) * spot.width;
        const x = spot.x + s * .8 + t * .6, z = spot.z + s * .6 - t * .8;
        const level = SWELL.reduce((sum, [h, a, b, pace]) => sum + h * Math.sin(x * a + z * b + pace * 7), 0);
        mean += level / n / 40;
        slope += level * s;
        spread += s * s;
    }
    const felt = swellUnder(spot, 7);
    assert(Math.abs(felt.heave - mean) < 1e-4);
    assert(Math.abs(felt.tilt - slope / spread) < 1e-4);
});

test('the bridge moves less than the water, by one number', () => {
    const reach = sway => {
        let most = 0;
        run({...FLOAT, sway}, 120, planks => { for (const {heave} of planks) most = Math.max(most, Math.abs(heave)); });
        return most;
    };
    const full = reach(1);
    assert(full > .002 && full < height);
    assert(Math.abs(reach(.5) - full / 2) < full * .01);
    assert.equal(reach(0), 0);
});

test('a struck plank dips, pulls its neighbours along, and settles without a swing', () => {
    const index = notes.findIndex(note => note.id === 'F4'), next = notes.findIndex(note => note.id === 'G4');
    let dip = 0, pulled = 0, over = 0, final;
    run({...FLOAT, sway: 0}, 8, (planks, time, bridge) => {
        if (time === 0) bridge.press(index);
        dip = Math.min(dip, planks[index].heave);
        pulled = Math.min(pulled, planks[next].heave);
        over = Math.max(over, ...planks.map(plank => plank.heave));
        final = planks[index].heave;
    });
    assert(dip < -.003 && dip > -.02, `dip ${dip}`);
    assert(pulled < dip * .1 && pulled > dip);
    assert(over < 1e-5 && Math.abs(final) < 1e-4);
});
