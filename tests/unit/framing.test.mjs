import test from 'node:test';
import assert from 'node:assert/strict';
import {framing, groundAt, sunAcross, waterlineOf} from '../../src/worlds/framing.js';
import {H, W, viewport} from '../../src/worlds/artwork.js';

const screens = [[390, 844], [360, 640], [820, 1180], [844, 390], [1280, 720], [2560, 1080]];
const keys = ['bamboo', 'sunset', 'alpine', 'sakura'];

test('a lifted gaze lands exactly on the cover fit of the prepared picture', () => {
    for (const [width, height] of screens) for (const key of keys) {
        const tall = width / height <= 2 / 3;
        const [w, h] = tall ? [640, 1160] : [1680, 984];
        const cover = Math.max(width / w, height / h);
        const f = framing({width, height, tall, waterline: waterlineOf(key), gaze: 1});
        const inside = viewport({width: w, height: h});
        assert(Math.abs(f.scale - inside.scale * cover) < 1e-9);
        assert(Math.abs(f.x - ((width - w * cover) / 2 + inside.x * cover)) < 1e-6);
        assert(Math.abs(f.y - ((height - h * cover) / 2 + inside.y * cover)) < 1e-6);
    }
});

test('the gaze moves steadily and never uncovers the edges of the painting', () => {
    for (const [width, height] of screens) for (const key of keys) {
        const tall = width / height <= 2 / 3;
        let previous;
        for (let i = 0; i <= 200; i++) {
            const f = framing({width, height, tall, waterline: waterlineOf(key), gaze: i / 200});
            assert(f.across * width / height <= 1 + 1e-9, 'sides stay inside the picture');
            assert(f.y <= 1e-6, 'the sky reaches the top');
            if (previous) assert(f.line >= previous.line - 1e-9 && f.line - previous.line < height * .01);
            previous = f;
        }
    }
});

test('a touch on the water is nearer the lower it is, and the sky is not water', () => {
    for (const [width, height] of screens) {
        const {horizon, line} = framing({width, height, tall: width / height <= 2 / 3, waterline: 420, gaze: 0});
        const view = {width, height, horizon};
        assert.equal(groundAt(width / 2, line - 2, view), null);
        const far = groundAt(width / 2, line + height * .1, view), near = groundAt(width / 2, height * .95, view);
        assert(near.z > far.z && far.z > -34);
        assert(Math.abs(near.x) < 1e-9);
        assert(groundAt(width * .8, height * .8, view).x > 0);
    }
});

test('the light stands under the painted sun', () => {
    for (const key of keys) for (const tall of [false, true]) {
        const at = sunAcross(key, tall);
        assert(at > .5 && at < 1);
    }
    assert(Math.abs(sunAcross('sunset', false) - 780 / W) < 1e-9);
    assert.equal(H, 820);
});
