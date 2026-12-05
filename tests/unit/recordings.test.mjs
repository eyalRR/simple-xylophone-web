import assert from 'node:assert/strict';
import {test} from 'node:test';
import {decodeTake, TAKE_PREFIX} from '../../src/recordings/storage.js';

const take = {id: 'studio-take', created: 1760000000000, duration: 700,
    notes: [[0, 'C4', 'xylophone'], [700, 'D#5', 'metallophone']]};
const key = TAKE_PREFIX + take.id;

test('reads the existing v1 local-storage format', () => {
    assert.deepEqual(decodeTake(key, JSON.stringify(take)), take);
    assert.deepEqual(decodeTake(key, JSON.stringify({...take, notes: [[0, 'C6', 'metallophone']]})).notes,
        [[0, 'C6', 'metallophone']]);
});

test('ignores malformed recordings without throwing', () => {
    for (const data of [null, '{', JSON.stringify({...take, id: 'different'}),
        JSON.stringify({...take, notes: [[10, 'C4', 'xylophone'], [0, 'C4', 'xylophone']]}),
        JSON.stringify({...take, notes: [[701, 'C4', 'xylophone']]}),
        JSON.stringify({...take, notes: [[0, 'A2', 'xylophone']]}),
        JSON.stringify({...take, notes: [[0, 'C4', 'piano']]})]) {
        assert.equal(decodeTake(key, data), null);
    }
    assert.equal(decodeTake('unrelated-storage', JSON.stringify(take)), null);
});
