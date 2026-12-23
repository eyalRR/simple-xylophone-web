import assert from 'node:assert/strict';
import {test} from 'node:test';
import {brookCourse} from '../../src/worlds/brook-art.js';
import {subjects} from '../../src/worlds/director.js';

test('the falls stay inside their picture and off the places of the creatures', () => {
    for (const tall of [true, false]) {
        const {area, steps, course} = brookCourse(tall);
        const scale = tall ? 1160 / 820 : 1.2, middle = tall ? 320 : 840;
        const width = y => {
            const i = Math.max(1, course.findIndex(point => point[0] >= y));
            const [a, b] = [course[i - 1], course[i]], t = (y - a[0]) / (b[0] - a[0]);
            return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        };
        for (const [y, x, w] of course.slice(0, -1)) assert.ok(x - w > area.x && x + w < area.x + area.w, 'at ' + y);
        steps.reduce((last, step) => {
            assert.ok(step.lip > last && step.foot > step.lip);
            return step.foot;
        }, area.y);
        for (const [name, places] of Object.entries(subjects.bamboo)) {
            const x = 700 + (places[Number(tall)][0] - middle) / scale, y = places[Number(tall)][1] / scale;
            if (y < 630) continue;
            const [cx, w] = width(y);
            assert.ok(Math.abs(x - cx) > w + 30, name + (tall ? ' tall' : ' wide'));
        }
    }
});
