import assert from 'node:assert/strict';
import {test} from 'node:test';
import {wildlife} from '../../src/worlds/artwork.js';

function flightPoints(key, band) {
    const points = [];
    let offset = 0;
    // Ignore the water and sailboat. Track the sky paths in painter coordinates.
    function point(x, y) { if (y + offset < 360) points.push(y + offset); }
    const ctx = {
        save() {}, restore() { offset = 0; }, rotate() {}, scale() {},
        beginPath() {}, closePath() {}, stroke() {}, fill() {},
        translate(x, y) { offset = y; },
        ellipse: point, moveTo: point, lineTo: point,
        quadraticCurveTo(x, y, x2, y2) { point(x, y); point(x2, y2); },
        bezierCurveTo(x, y, x2, y2, x3, y3) { point(x, y); point(x2, y2); point(x3, y3); },
    };
    for (let t = 0; t < 30; t += .5) wildlife(ctx, key, t, 0, 1400, band);
    return points;
}

for (const key of ['bamboo', 'sunset', 'alpine', 'sakura']) {
    test(key + ' keeps the full flight cycle above the instrument', () => {
        const standard = flightPoints(key);
        assert(standard.length);
        assert.deepEqual(flightPoints(key, {top: 60, bottom: 355}), standard);
        const band = {top: 80, bottom: 190};
        const adjusted = flightPoints(key, band);
        assert.equal(adjusted.length, standard.length);
        assert(adjusted.every(y => y >= band.top && y <= band.bottom));
    });
}
