import test from 'node:test';
import assert from 'node:assert/strict';
import {fragment as brook} from '../../src/worlds/brook-shader.js';
import {fragment as water} from '../../src/worlds/water-shader.js';

// Desktops compute with 32 bits either way, so only phones show when this is missing.
test('the noise in the water asks for whole numbers of 32 bits before it uses them', () => {
    for (const source of [water, brook]) {
        const asked = source.indexOf('precision highp int;');
        assert(asked > 0 && asked < source.indexOf('uvec2'));
    }
});
