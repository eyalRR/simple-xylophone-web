import test from 'node:test';
import assert from 'node:assert/strict';
import {ring, SWELL, swellSource, waterLevel} from '../../src/worlds/swell.js';
import {fragment} from '../../src/worlds/water-shader.js';

test('the drawn water and the floating bars share one swell', () => {
    assert(fragment.includes(swellSource));
    assert.equal(swellSource.match(/sin\(/g).length, SWELL.length);
});

test('the open water moves gently, and never in jumps', () => {
    let low = 0, high = 0, before = waterLevel(0, -3, 0);
    for (let time = 0; time < 300; time += 1 / 30) {
        const level = waterLevel(0, -3, time);
        assert(Math.abs(level - before) < .001);
        before = level;
        low = Math.min(low, level);
        high = Math.max(high, level);
    }
    assert(high - low > .03 && high < .03 && low > -.03);
});

test('a strike lifts its neighbours in turn, and then the water settles', () => {
    const strikes = [[0, 0, 10, 1]];
    const lift = (x, time) => Math.abs(waterLevel(x, 0, time, strikes) - waterLevel(x, 0, time));
    assert.equal(lift(3, 10.5), 0);
    assert(lift(1, 10.6) > .003);
    assert(lift(1, 18.9) < .001);
    assert.equal(ring(1, 9.5, 1), 0);
});
