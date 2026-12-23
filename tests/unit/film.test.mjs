import test from 'node:test';
import assert from 'node:assert/strict';
import {createFilm, RULES, SCENE, sceneAt} from '../../src/worlds/film.js';
import {closeUp, frames, position, subjects} from '../../src/worlds/director.js';
import {drifting, seenOn} from './landscapes.mjs';

// The rules of docs/DIRECTION.md, held for an hour in every landscape and screen shape.
const shapes = [390/844, 768/1024, 16/9];
const worlds = Object.keys(subjects);

function flock(world, aspect, clock) {
    const across = aspect <= 2/3 ? 536 / 1.2 : 1400, unit = 1 / across, span = across + 140;
    return (ahead, name) => name ? drifting(ahead, name)
        : {x: ((span * .38 + (clock.now + ahead) * (world === 'sunset' ? 7 : 5.4)) % span - 70) * unit, y: .26, unit};
}

function hour(world, aspect, seed = 7) {
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const film = createFilm(world, random), clock = {now: 0}, scenes = [];
    while (clock.now < 3600) {
        const rest = film.rest();
        clock.now += rest;
        const plan = film.next(aspect, flock(world, aspect, clock));
        if (!plan) continue;
        scenes.push({...plan, rest, start: clock.now});
        film.complete(plan.name);
        clock.now += SCENE;
    }
    return scenes;
}

test('the place comes first: rests between scenes, and longer as the film goes on', () => {
    for (const world of worlds) for (const aspect of shapes) {
        const scenes = hour(world, aspect);
        assert.equal(scenes[0].rest, RULES.arrival, 'the first sign comes soon after arriving');
        let last = 0;
        for (const scene of scenes.slice(1)) {
            assert(scene.rest >= 20 && scene.rest <= 45);
            assert(scene.rest >= last);
            last = scene.rest;
        }
        assert.equal(last, 45);
        for (let from = 0; from <= 3000; from += 600) {
            const inside = scenes.filter(({start}) => start >= from && start < from + 600);
            assert(inside.length >= 5 && inside.length <= 7, world + ': ' + inside.length + ' scenes in ten minutes');
            const close = inside.length * (SCENE - RULES.sign);
            assert(close <= .6 * 600, 'the wide view keeps its share of the time');
        }
    }
});

test('a close-up stands still, and only dissolves in and out of the wide view', () => {
    let shown = 0, last = sceneAt(0);
    assert.equal(last.opacity, 0);
    for (let t = .05; t <= SCENE; t += .05) {
        const now = sceneAt(t);
        assert(Math.abs(now.opacity - last.opacity) < .05 * 2 / RULES.dissolve, 'no cuts');
        assert(now.push >= last.push && now.push <= 1 + RULES.push);
        assert((now.push - last.push) / .05 < .003, 'the push is too slow to notice');
        if (now.opacity === 1) shown += .05;
        last = now;
    }
    assert(shown >= 25, 'a close-up lasts');
    assert(RULES.push <= .04);
    assert.equal(sceneAt(SCENE).opacity, 0);
    assert(sceneAt(SCENE).done);
});

test('a sign comes before the reveal, the sound before the picture, and the subject leaves first', () => {
    assert(sceneAt(RULES.sign - .1).sign > .9 && sceneAt(RULES.sign).opacity === 0);
    assert(RULES.sign >= 10);
    const heard = sceneAt(RULES.sign).listen;
    assert(heard > .1 && heard < .6);
    let last = 0;
    for (let t = 0; t <= SCENE; t += .1) {
        const {listen, opacity, act} = sceneAt(t);
        assert(Math.abs(listen - last) < .1 * 2 / 12, 'the sound never jumps');
        if (act > 0 && act < 1) assert.equal(opacity, 1, 'the whole action is seen');
        last = listen;
    }
    const gone = RULES.sign + RULES.dissolve + RULES.hold - RULES.empty;
    assert.equal(sceneAt(gone).act, 1);
    assert.equal(sceneAt(gone + RULES.empty).opacity, 1);
});

test('the landscape stays around every subject, and the frame never leaves the painting', () => {
    for (const [name, [subject, frame]] of Object.entries(frames)) assert(subject * 3 <= frame * 1.001, name);
    for (const world of worlds) for (const aspect of shapes) {
        for (const {name, view: {zoom, x, y}} of hour(world, aspect)) {
            assert(zoom > RULES.closest && zoom < 21, name + ' at ' + zoom);
            for (const offset of [x, y]) assert(offset <= 0 && offset >= 1 - zoom);
            if (!subjects[world][name]) continue;
            const p = position(name, aspect, world);
            for (const [axis, offset] of [['x', x], ['y', y]]) {
                const at = offset + zoom * p[axis];
                assert(at > .12 && at < .88, name + ' stands too near the edge in ' + world);
            }
        }
    }
});

test('every subject is met before any returns, and never twice in a row', () => {
    for (const world of worlds) for (const aspect of shapes) {
        const names = hour(world, aspect).map(scene => scene.name);
        names.forEach((name, i) => i && assert.notEqual(name, names[i-1]));
        const met = names.filter(name => name !== 'herons');
        const all = seenOn(world, aspect).filter(name => closeUp(name, aspect, world, drifting).zoom > RULES.closest);
        assert.deepEqual([...new Set(met.slice(0, all.length))].sort(), all.sort(), world);
    }
});

test('a flock is filmed only while it crosses the middle of the frame', () => {
    const film = () => createFilm('bamboo', () => .5);
    const at = x => ahead => ({x: x + .0071 * ahead, y: .25, unit: .0013});
    assert.equal(film().next(16/9, at(.3)).name, 'herons');
    assert.notEqual(film().next(16/9, at(.7)).name, 'herons');
    const wrap = ahead => ({x: ahead > 40 ? .1 + .001 * ahead : .5, y: .25, unit: .0013});
    assert.notEqual(film().next(16/9, wrap).name, 'herons');
});
