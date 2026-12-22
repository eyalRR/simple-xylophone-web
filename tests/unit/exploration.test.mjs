import test from 'node:test';
import assert from 'node:assert/strict';
import {reframe} from '../../src/worlds/exploration.js';

const initial = {zoom: 1, x: 0, y: 0};

test('successive gestures keep the point under the moving midpoint', () => {
    const start = {x: .77, y: .23};
    const middle = {x: .7, y: .26};
    const end = {x: .64, y: .28};
    const first = reframe(initial, 2, start, middle);
    const second = reframe(first, 1.6, middle, end);
    for (const axis of ['x','y']) {
        assert(Math.abs((end[axis] - second[axis]) / second.zoom - start[axis]) < 1e-8);
    }
    assert.deepEqual(reframe(second, 1 / 3.2, end, start), initial);
});

test('valley pan and zoom stay bounded at each corner', () => {
    for (const x of [0, 1]) for (const y of [0, 1]) {
        const edge = {x, y};
        const close = reframe(initial, 30, edge);
        assert.equal(close.zoom, 25);
        const pan = reframe(close, 1, edge, {x: 10*x-5, y: 10*y-5});
        for (const axis of ['x','y']) assert(pan[axis] >= 1-pan.zoom && pan[axis] <= 0);
        assert.deepEqual(reframe(pan, .01), initial);
    }
});
