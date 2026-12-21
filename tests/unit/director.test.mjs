import test from 'node:test';
import assert from 'node:assert/strict';
import {journey, itinerary, subjects} from '../../src/worlds/director.js';

const home = {zoom:1, x:0, y:0};
test('automatic framing stays inside the painting and returns to the exact overview', () => {
    for (const aspect of [390/844, 768/1024, 1, 16/9, 21/9]) {
        let from = home;
        for (const name of [...Object.keys(subjects), null]) {
            const shot = journey(from, name, aspect);
            assert.deepEqual(shot.frame(0, 0), from);
            assert(shot.seconds >= 12 && shot.seconds <= 35);
            for (let i=1; i<=200; i++) {
                const frame = shot.frame(i/200, i*shot.seconds/200);
                assert(frame.zoom >= 1 && frame.zoom <= 4.25);
                for (const offset of [frame.x,frame.y]) assert(offset <= 0 && offset >= 1-frame.zoom);
            }
            from = shot.frame(1, shot.seconds);
        }
        assert.deepEqual(from,home);
    }
});

test('two nearby observations alternate with a wide view and avoid recent subjects', () => {
    for (const aspect of [390/844, 16/9]) {
        const recent = [];
        for (let i=0; i<30; i++) {
            const next = itinerary(aspect, recent, () => .5);
            if (!i) assert.equal(next, 'shoal');
            if (i%3 === 2) assert.equal(next, null);
            else {
                assert(next);
                assert(!recent.slice(-5).includes(next));
            }
            recent.push(next);
        }
    }
});

test('the tracking shot settles even as the fish keep moving', () => {
    const shot = journey(home, 'shoal', 390/844);
    assert.notDeepEqual(shot.frame(.6,1), shot.frame(.6,9));
    assert.deepEqual(shot.frame(1,1), shot.frame(1,9));
});
