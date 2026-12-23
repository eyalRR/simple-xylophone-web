import test from 'node:test';
import assert from 'node:assert/strict';
import {reframe} from '../../src/worlds/exploration.js';
import {closeUp, glide, pace, subjects as worlds, insectClock, position, subjectAt} from '../../src/worlds/director.js';
import {drifting, seenOn} from './landscapes.mjs';

const subjects = worlds.bamboo;
const home = {zoom:1, x:0, y:0};
test('a visit stays inside the painting, never rushes, and comes back to the exact overview', () => {
    for (const world of Object.keys(worlds)) for (const aspect of [390/844, 768/1024, 1, 16/9, 21/9]) {
        let from = home;
        for (const name of [...seenOn(world, aspect), null]) {
            const to = name ? closeUp(name, aspect, world, drifting) : home;
            const move = glide(from, to);
            assert.deepEqual(move.frame(0), from);
            let last = from;
            for (let i = 1; i <= 200; i++) {
                const view = move.frame(i/200);
                assert(view.zoom >= 1 && view.zoom <= 25);
                for (const offset of [view.x, view.y]) assert(offset <= 0 && offset >= 1-view.zoom, world + ' ' + name);
                const speed = Math.abs(Math.log2(view.zoom/last.zoom)) * 200 / move.seconds;
                assert(speed <= pace * 1.01, 'closer than ' + pace + ' doublings a second');
                last = view;
            }
            assert.deepEqual(last, to);
            from = to;
        }
    }
});

test('insect time eases into and out of one slow-motion observation without skipping', () => {
    const aspect = 390/844;
    const view = closeUp('lilies', aspect);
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

test('a manual crop resumes smoothly even near the edges and at shallow zoom', () => {
    for (const zoom of [1.01, 2, 5, 10]) {
        const from = {zoom, x:1-zoom, y:0};
        for (const name of ['bank', 'lilies', 'shoal']) {
            const move = glide(from, closeUp(name, 390/844));
            const first = move.frame(.001), last = move.frame(.999), end = move.frame(1);
            for (const axis of ['x','y','zoom']) {
                assert(Math.abs(first[axis]-from[axis]) < .00001);
                assert(Math.abs(end[axis]-last[axis]) < .00001);
            }
        }
    }
});

test('a tap finds the creature under the finger in both paintings and at any zoom', () => {
    for (const [width, height] of [[390, 844], [1280, 720]]) {
        const aspect = width / height, reach = 30 / height;
        for (const name of Object.keys(subjects)) {
            const p = position(name, aspect);
            assert.equal(subjectAt(p, home, aspect, reach), name);
            const near = reframe(home, 6, p);
            const at = {x: near.x + near.zoom * p.x, y: near.y + near.zoom * p.y};
            assert.equal(subjectAt(at, near, aspect, reach), name);
        }
        assert.equal(subjectAt({x: .5, y: .02}, home, aspect, reach), null);
    }
});

test('a tap finds what lives in the other landscapes, including what travels', () => {
    for (const world of ['sunset', 'alpine', 'sakura']) for (const aspect of [390/844, 16/9]) {
        for (const name of seenOn(world, aspect)) {
            const p = ['boat', 'butterflies'].includes(name) ? drifting(0, name) : position(name, aspect, world);
            assert.equal(subjectAt(p, home, aspect, .035, world, drifting), name, world);
        }
    }
});
