import assert from 'node:assert/strict';
import {test} from 'node:test';
import {crests} from '../../src/worlds/surf-data.js';
import {createTide, DURATION, runup, waveCount} from '../../src/worlds/surf.js';

test('the water stands highest within 0.3 seconds of each loud wave', () => {
    let near = 0;
    for (const crest of crests) {
        let best = 0, when = 0;
        for (let t = -.9; t <= .9; t += .05) if (runup(crest + t) > best) [best, when] = [runup(crest + t), t];
        // A faint wave can drown in the backwash of a strong one.
        if (Math.abs(when) <= .3) near++;
    }
    assert.ok(near / crests.length > .75, near + ' of ' + crests.length);
});

test('waves are counted without a jump, also where the recording loops', () => {
    for (const [i, crest] of crests.entries()) assert.ok(Math.abs(waveCount(crest) - (i + 1)) < 1e-6);
    for (let t = 0; t < DURATION * 2; t += .05) {
        const step = waveCount(t + .05) - waveCount(t);
        assert.ok(step > 0 && step < .06, 'at ' + t);
        assert.ok(Math.abs(runup(t + .05) - runup(t)) < .12, 'at ' + t);
    }
});

test('the sea catches up with its recording without a visible jump', () => {
    for (const [start, heard] of [[10, 11.5], [11.5, 10], [117.5, .8], [10, 70]]) {
        const tide = createTide(start);
        let sound = heard, before = tide.time();
        for (let i = 0; i < 60 * 12; i++) {
            sound = (sound + 1 / 60) % DURATION;
            const strength = tide.strength();
            tide.advance(1 / 60, sound);
            const step = Math.abs(tide.time() - before);
            if (strength > .02) assert.ok(step < .03 || step > DURATION - .03, 'jumped ' + step);
            before = tide.time();
        }
        const gap = Math.abs(tide.time() - sound);
        assert.ok(Math.min(gap, DURATION - gap) < .05, start + ' to ' + heard);
        assert.equal(tide.strength(), 1);
    }
});

test('without sound the sea keeps its own time', () => {
    const tide = createTide(5);
    for (let i = 0; i < 100; i++) tide.advance(.05);
    assert.ok(Math.abs(tide.time() - 10) < 1e-6);
});

test('the sea stays with its recording at three frames a second', () => {
    const tide = createTide(20);
    let sound = 20;
    for (let i = 0; i < 90; i++) {
        sound += 1 / 3;
        tide.advance(1 / 3, sound % DURATION);
        assert.equal(tide.strength(), 1);
        assert.ok(Math.abs(tide.time() - sound % DURATION) < .3);
    }
});
