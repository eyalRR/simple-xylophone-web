import test from 'node:test';
import assert from 'node:assert/strict';
import {reframe} from '../../src/worlds/exploration.js';
import {journey, createDirector, subjects as worlds, insectClock, position, subjectAt} from '../../src/worlds/director.js';

const subjects = worlds.bamboo;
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
                assert(frame.zoom >= 1 && frame.zoom <= 25);
                for (const offset of [frame.x,frame.y]) assert(offset <= 0 && offset >= 1-frame.zoom);
            }
            from = shot.frame(1, shot.seconds);
        }
        assert.deepEqual(from,home);
    }
});

test('every accessible subject gets a close-up before repeats, even with constant randomness', () => {
    for (const aspect of [.4,390/844,16/9,844/390]) {
        const director = createDirector(() => .5);
        const seen = new Set();
        const absent = () => ({x:1.1, y:.2, unit:.001});
        for (let i=0; i<10; i++) {
            const name = director.choose(aspect, 20*i, absent, home);
            if (name) {
                assert(!seen.has(name));
                seen.add(name);
            }
            director.complete(name);
        }
        assert.equal(seen.size,7);
    }
});

test('follow the entire flock and skip a flight about to leave or wrap', () => {
    for (const aspect of [390/844, 16/9]) {
        const unit = Math.max(1/1400, 1/(820*aspect));
        let now = 0;
        const flight = ahead => ({x:.24+unit*5.4*(now+ahead), y:.24, unit});
        const director = createDirector();
        director.complete('meadow');
        director.complete('landing');
        assert.equal(director.choose(aspect, 0, flight, home), 'herons');
        const shot = journey(home,'herons',aspect,0,flight);
        for (now = 18; now<=28; now+=.1) {
            const v = shot.frame(now/18,now);
            const lead = v.x + flight(0).x*v.zoom;
            assert(lead + 17*unit*v.zoom < 1);
            assert(lead - 67*unit*v.zoom > 0);
        }
        const step = time => {
            now = time;
            return shot.frame(now/shot.seconds,now).x;
        };
        const cruise = Math.abs(step(25.9)-step(26));
        const braking = Math.abs(step(26.9)-step(27));
        const stop = Math.abs(step(27.9)-step(28));
        assert(cruise > braking && braking > stop && stop < .04*cruise);
        const wrap = t => ({x: t>23 ? .1 : .86, y:.25,unit});
        assert.notEqual(director.choose(aspect, 0, wrap, home), 'herons');
    }
});

test('the tracking shot settles even as the fish keep moving', () => {
    const shot = journey(home, 'shoal', 390/844);
    assert.notDeepEqual(shot.frame(.6,1), shot.frame(.6,9));
    assert.deepEqual(shot.frame(1,1), shot.frame(1,9));
});

test('the lake crossing frames the lily before the final push in', () => {
    for (const aspect of [360/800,390/844, 16/9]) {
        const fish = journey(home, 'shoal', aspect).frame(1, 16);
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

test('the full shoal and flower share the frame before the macro approach', () => {
    for (const aspect of [.4, .45, 390/844, 9/16, 16/9, 21/9]) {
        const start = journey(home, 'shoal', aspect).frame(1, 16);
        for (const variation of [-1, 1]) {
            const mid = journey(start, 'lilies', aspect, variation).frame(.5, 28);
            if (aspect >= .45 && aspect <= 2/3) {
                assert(mid.y + .241*mid.zoom < 0, 'the sun clears the controls');
            }
            for (const [name, radius] of [['shoal', 56], ['lilies', 26]]) {
                const p = position(name, aspect);
                const x = mid.x + p.x * mid.zoom;
                const margin = radius * p.scale * mid.zoom / aspect;
                assert(x > margin && x < 1-margin, name + ' cropped at aspect ' + aspect);
            }
        }
    }
});

test('a manual crop resumes smoothly even near the edges and at shallow zoom', () => {
    for (const zoom of [1.01, 2, 5, 10]) {
        const from = {zoom, x:1-zoom, y:0};
        for (const name of ['bank', 'lilies', 'shoal']) {
            const move = journey(from, name, 390/844, .6);
            const first = move.frame(.001, 0);
            const last = move.frame(.999, 0);
            const end = move.frame(1, 0);
            for (const axis of ['x','y','zoom']) {
                assert(Math.abs(first[axis]-from[axis]) < .00001);
                assert(Math.abs(end[axis]-last[axis]) < .00001);
            }
            assert.notDeepEqual(move.frame(.2, 1), from);
        }
    }
});

test('portrait pullback opens before tilting to the flock and respects its departure', () => {
    const aspect = 390/844;
    const mouse = journey(home,'meadow',aspect).frame(1,20);
    let now = 0;
    const flight = ahead => ({x:.24+.01425*(now+ahead),y:.24,unit:1/(820*aspect)});
    const shot = journey(mouse,'herons',aspect,0,flight);
    assert.equal(shot.seconds,26);
    let prev = mouse;
    for (let i=1; i<=60*shot.seconds; i++) {
        now = i/60;
        const next = shot.frame(now/shot.seconds,now);
        const ratio = next.zoom/prev.zoom;
        const dx = next.x+(.5-prev.x)*ratio-.5;
        const dy = next.y+(.5-prev.y)*ratio-.5;
        assert(Math.hypot(dx*390,dy*844)<2.5);
        prev = next;
    }
    now = 0;
    const late = ahead => ({...flight(ahead),x:.44+.01425*ahead});
    assert.notEqual(createDirector().choose(aspect,now,late,mouse),'herons');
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

const drifting = (ahead, name) => name === 'boat' ? {x: .85, y: .47, unit: .002}
    : name === 'butterflies' ? {x: .4, y: .36, unit: .002} : {x: 1.1, y: .2, unit: .001};
const seenOn = (world, aspect) => {
    const tall = Number(aspect <= 2/3);
    const still = Object.keys(worlds[world]).filter(name => worlds[world][name][tall]).filter(name => {
        const {x} = position(name, aspect, world);
        return x > .015 && x < .985;
    });
    return [...still, ...{sunset: ['boat'], sakura: ['butterflies']}[world] ?? []];
};

test('every landscape shows all it has before repeating, inside its painting', () => {
    for (const world of Object.keys(worlds)) for (const aspect of [390/844, 768/1024, 16/9, 21/9]) {
        const director = createDirector(() => .5, world);
        const seen = new Set();
        let from = home;
        for (let i = 0; i < 16; i++) {
            const name = director.choose(aspect, 20*i, drifting, from);
            if (name && seen.size < seenOn(world, aspect).length) assert(!seen.has(name), world + ' repeats ' + name);
            const shot = journey(from, name, aspect, .4, drifting, world);
            for (let step = 1; step <= 60; step++) {
                const {zoom, x, y} = shot.frame(step/60, step);
                assert(zoom >= 1 && zoom <= 25);
                for (const offset of [x, y]) assert(offset <= 0 && offset >= 1-zoom, world + ' ' + name);
            }
            from = shot.frame(1, 60);
            if (name) seen.add(name);
            director.complete(name);
        }
        assert.deepEqual([...seen].sort(), seenOn(world, aspect).sort(), world + ' at ' + aspect);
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
