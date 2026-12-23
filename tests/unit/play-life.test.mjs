import test from 'node:test';
import assert from 'node:assert/strict';
import {framing, waterlineOf} from '../../src/worlds/framing.js';
import {subjects} from '../../src/worlds/director.js';

// The painters prepare their brushes on import. Nothing is drawn here.
globalThis.Path2D ??= class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} addPath() {} ellipse() {} arc() {} rect() {} };
const {extraPlaces, restingPlace} = await import('../../src/worlds/play-life.js');
const screens = [[320, 568], [390, 844], [820, 1180], [844, 390], [1280, 720], [1440, 900], [2560, 1080]];

test('creatures around the bars stay on the screen, fish on the water and swifts in the sky', () => {
    for (const [width, height] of screens) for (const key of Object.keys(subjects)) {
        const {horizon} = framing({width, height, tall: width / height <= 2 / 3, waterline: waterlineOf(key), gaze: 0});
        const view = {width, height, horizon, sky: 110};
        const line = height * (.5 - horizon);
        const named = Object.keys(subjects[key]).map(name => [name, restingPlace(key, name, view)]).filter(([, spot]) => spot);
        assert(named.length > 0);
        for (const [name, {x, y, scale}] of [...named, ...extraPlaces(key, view).map(spot => ['extra', spot])]) {
            const where = [key, name, width, height].join(' ');
            assert(x > 10 && x < width - 10, where);
            assert(scale > .2 && scale < 3, where + ' ' + scale);
            if (name === 'swifts') assert(y >= 20 && y < line, where);
            else assert(y > line && y < height - 20, where);
        }
    }
});
