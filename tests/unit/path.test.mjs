import test from 'node:test';
import assert from 'node:assert/strict';
import {corners, layPath, LEVEL, pickPath} from '../../src/instrument/path.js';
import {framing, screenAt, waterlineOf} from '../../src/worlds/framing.js';
import {NOTES} from '../../src/instrument/notes.js';

const screens = [[320, 568], [360, 640], [390, 844], [412, 915], [768, 1024], [820, 1180]];
const keys = ['bamboo', 'sunset', 'alpine', 'sakura'];

function laid(width, height, key) {
    const {horizon} = framing({width, height, tall: width / height <= 2 / 3, waterline: waterlineOf(key), gaze: 0});
    const view = {width, height, horizon};
    return {view, bars: layPath(view, {top: Math.max(.335, 141 / height)})};
}

test('all 25 bars of the path fit the screen, below the horizon', () => {
    for (const [width, height] of screens) for (const key of keys) {
        const {view, bars} = laid(width, height, key);
        assert.equal(bars.length, 25);
        const line = (.5 - view.horizon) * height;
        for (const bar of bars) for (const {x, y} of corners(bar, view)) {
            assert(x >= 0 && x <= width, bar.note.id + ' at ' + width);
            assert(y > line && y <= height * .986, bar.note.id + ' at ' + width + ' x ' + height);
        }
    }
});

test('the path rises in pitch away from the player, with the accidentals on the left', () => {
    for (const [width, height] of screens) {
        const {view, bars} = laid(width, height, 'bamboo');
        const at = bars.map(bar => screenAt(bar.x, LEVEL, bar.z, view));
        const naturals = bars.map((bar, i) => i).filter(i => !NOTES[i].isSharp);
        naturals.slice(1).forEach((i, n) => assert(at[i].y < at[naturals[n]].y));
        NOTES.forEach((note, i) => {
            if (!note.isSharp) return;
            for (const n of naturals) {
                if (Math.abs(NOTES[n].posIndex - note.posIndex) < 1) assert(at[i].x < at[n].x, note.id);
            }
        });
    }
});

test('a finger on any bar plays that bar, and open water plays nothing', () => {
    for (const [width, height] of screens) for (const key of keys) {
        const {view, bars} = laid(width, height, key);
        bars.forEach((bar, index) => {
            const {x, y} = screenAt(bar.x, LEVEL, bar.z, view);
            for (const dx of [-8, 0, 8]) assert.equal(pickPath(bars, x + dx, y, view), index);
        });
        assert.equal(pickPath(bars, width * .97, height * .55, view), -1);
        assert.equal(pickPath(bars, width / 2, 20, view), -1);
    }
});
