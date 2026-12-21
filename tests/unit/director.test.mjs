import test from 'node:test';
import assert from 'node:assert/strict';
import {reframe} from '../../src/worlds/exploration.js';
import {journey, itinerary, subjects, insectClock} from '../../src/worlds/director.js';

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
                assert(frame.zoom >= 1 && frame.zoom <= (name === 'lilies' || from.zoom > 5 ? 11 : 4.25));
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

test('the first crossing frames the lily before the final push in', () => {
    for (const aspect of [360/800,390/844, 16/9]) {
        const fish = journey(home, 'shoal', aspect).frame(1, 16);
        assert.equal(itinerary(aspect, ['shoal']), 'lilies');
        const shot = journey(fish, 'lilies', aspect);
        assert.equal(shot.seconds, 24);
        assert(shot.frame(.25, 22).zoom < fish.zoom);
        const crossing = shot.frame(.5, 28);
        const tall = aspect <= 2/3;
        const [x] = subjects.lilies[Number(tall)];
        const w = tall ? 640 : 1680;
        const h = tall ? 1160 : 984;
        const scale = Math.max(1/w, 1/(aspect*h));
        const flower = crossing.x + crossing.zoom*(.5+(x-w/2)*scale);
        assert(flower > .23 && flower < .46);
        const close = shot.frame(1, 40);
        assert(close.zoom > 8);
        const pan = reframe(close, 1, {x:.5,y:.5}, {x:.51,y:.5});
        assert.equal(pan.zoom, close.zoom);
        assert(Math.abs(pan.x-close.x-.01) < 1e-8);
        assert.deepEqual(reframe(close, .01), home);
        assert.deepEqual(journey(close, null, aspect).frame(1, 64), home);
    }
});

test('insect time eases into and out of one slow-motion observation without skipping', () => {
    const aspect = 390/844;
    const view = journey(home, 'lilies', aspect).frame(1, 24);
    const clock = insectClock();
    let time = 0;
    for (let i = 1; i <= 16*60; i++) {
        const next = clock(1/60, view, aspect);
        const rate = (next-time)*60;
        assert(rate >= .199 && rate <= 1.001);
        if (i === 360) assert(Math.abs(rate-.2) < .001);
        if (i === 960) assert(rate > .999);
        time = next;
    }
    const elsewhere = insectClock();
    for (let i = 1; i <= 120; i++) {
        assert(Math.abs(elsewhere(.05, {zoom:9, x:0, y:0}, aspect)-i*.05) < 1e-8);
    }
});
