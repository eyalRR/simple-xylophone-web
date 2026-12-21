import assert from 'node:assert/strict';
import test from 'node:test';
import {valleyMix} from '../../src/audio/valley-sound.js';
import {journey, position} from '../../src/worlds/director.js';

const home = {zoom:1, x:0, y:0};
test('the overview keeps only the original stream', () => {
    const mix = valleyMix(home, 16/9);
    assert.equal(mix.bed, 1);
    for (const track of [mix.stream, mix.wind, mix.birds]) assert.equal(track.gain, 0);
});

test('both paintings bring forward the sound of the subject in frame', () => {
    for (const aspect of [390/844,16/9]) {
        const at = name => valleyMix(journey(home,name,aspect).frame(1,0), aspect);
        const water = at('lilies'), grass = at('meadow'), sky = at('swifts');
        assert(water.stream.gain > 2*grass.stream.gain);
        assert(grass.wind.gain > water.wind.gain);
        assert(sky.birds.gain > sky.stream.gain);
        assert(water.stream.cutoff > sky.stream.cutoff);
        const p = position('lilies', aspect);
        const pan = offset => valleyMix({zoom:8,x:.5-8*p.x+offset,y:.5-8*p.y},aspect).stream.pan;
        assert(pan(-.4) < 0 && pan(.4) > 0);
    }
});
