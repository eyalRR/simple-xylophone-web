import assert from 'node:assert/strict';
import test from 'node:test';
import {pointMix} from '../../src/audio/close-ups.js';
import {valleyMix} from '../../src/audio/valley-sound.js';
import {closeUp, position} from '../../src/worlds/director.js';

const home = {zoom:1, x:0, y:0};
test('the overview keeps only the original stream', () => {
    const mix = valleyMix(home, 16/9);
    assert.equal(mix.bed, 1);
    for (const track of [mix.stream, mix.wind, mix.birds]) assert.equal(track.gain, 0);
});

test('both paintings bring forward the sound of the subject in frame', () => {
    for (const aspect of [390/844,16/9]) {
        const at = name => valleyMix(closeUp(name,aspect), aspect);
        const water = at('lilies'), grass = at('meadow'), sky = at('swifts');
        assert(water.stream.gain > 1.7*grass.stream.gain);
        assert(grass.wind.gain > water.wind.gain);
        assert(sky.birds.gain > sky.stream.gain);
        assert(water.stream.cutoff > sky.stream.cutoff);
        const p = position('lilies', aspect);
        const pan = offset => valleyMix({zoom:8,x:.5-8*p.x+offset,y:.5-8*p.y},aspect).stream.pan;
        assert(pan(-.4) < 0 && pan(.4) > 0);
    }
});

test('a moving source crosses the stereo field and recedes beyond the frame', () => {
    for (const aspect of [390/844, 16/9]) {
        const view = {zoom: 6, x: -2.5, y: -2.5};
        const at = x => pointMix(view, aspect, {x, y: .5});
        assert.equal(pointMix(home, aspect, {x: .5, y: .5}).gain, 0);
        assert(at(.45).pan < 0 && at(.55).pan > 0);
        assert(at(.5).gain > at(.55).gain && at(.55).gain > at(.9).gain);
        assert(at(.5).cutoff > at(.9).cutoff);
        const half = pointMix({shot: view, amount: .5}, aspect, {x: .55, y: .5});
        assert.equal(half.pan, at(.55).pan);
        assert.equal(half.gain, at(.55).gain / 2);
    }
});
