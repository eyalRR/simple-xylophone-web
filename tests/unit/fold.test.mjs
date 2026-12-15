import {test} from 'node:test';
import assert from 'node:assert/strict';
import {barPose, casingPose, carriage, halves, OPEN_SECONDS} from '../../src/instrument/fold.js';
import {NOTES} from '../../src/instrument/notes.js';

test('the centre split separates B4 from C5 and preserves both octaves', () => {
    assert.equal(NOTES.filter(n => n.posIndex < 6.5).length, 12);
    assert.equal(NOTES.filter(n => n.posIndex > 6.5).length, 13);
    for (const half of halves) {
        const wide = carriage(half, casingPose(0), false, 20);
        const tall = carriage(half, casingPose(0), true, 20);
        assert.equal(wide.x, half.center);
        assert.equal(tall.x, 0);
        assert.equal(Math.sign(tall.z), -half.side);
    }
});

test('bars release before rolling and pack only after the roll', () => {
    for (const note of NOTES) {
        assert.deepEqual(barPose(note, 0), {release: 0, lift: 0, roll: 0, highlight: 0});
        for (let i = 0; i <= 420; i++) {
            const t = i / 100;
            const pose = barPose(note, t);
            if (pose.roll > 0) {
                assert.equal(pose.release, 1);
                assert.equal(pose.lift, 1);
            }
            if (casingPose(t).gather > 0) assert.equal(pose.roll, 1);
        }
    }
    assert.equal(casingPose(OPEN_SECONDS).travel, 1);
});
