import assert from 'node:assert/strict';
import * as hebcal from '@hebcal/core';
import {findHoliday} from '../../src/holidays/calendar.js';
import {HOLIDAY_SONGS as catalog, pickHolidaySong} from '../../src/holidays/catalog.js';
import {NOTES} from '../../src/instrument/notes.js';

const pitches = new Set(NOTES.map(note => note.id));
assert.equal(pitches.size, 25);
assert.equal(Object.keys(catalog).length, 9);
assert.equal(catalog.YOM_KIPPUR, undefined);
assert.equal(catalog.PURIM.songs[0].title, 'אני פורים');
assert.equal(catalog.HANUKKAH.songs[1].title, 'סביבון סוב סוב סוב');
const ids = new Set();
for (const [holiday, {songs}] of Object.entries(catalog)) {
    assert.equal(songs.length, 2, holiday);
    const first = pickHolidaySong(holiday, null, () => 0);
    assert.notEqual(pickHolidaySong(holiday, first.id, () => 0).id, first.id);
    for (const song of songs) {
        assert(!ids.has(song.id), song.id);
        ids.add(song.id);
        assert(song.bpm > 0 && song.notes.length > 8, song.id);
        assert(!song.original && song.source && song.credit, song.id);
        let previousBeat = -1;
        for (const [pitch, beat, length, velocity] of song.notes) {
            assert(pitches.has(pitch), song.id + ': ' + pitch);
            assert(beat >= 0 && beat >= previousBeat && length > 0, song.id);
            assert(velocity > 0 && velocity <= 1, song.id);
            previousBeat = beat;
        }
    }
}
const dateCases = [
    ['2026-09-13T12:00:00Z', 'ROSH_HASHANAH', 0],
    ['2026-09-21T12:00:00Z', null],
    ['2026-09-29T12:00:00Z', 'SUKKOT', 0],
    ['2026-12-06T12:00:00Z', 'HANUKKAH', 0],
    ['2027-01-23T12:00:00Z', 'TU_BISHVAT', 0],
    ['2027-03-23T12:00:00Z', 'PURIM', 0],
    ['2027-04-20T12:00:00Z', 'PASSOVER', 2],
    ['2027-04-26T12:00:00Z', 'PASSOVER', 0],
    ['2027-05-12T12:00:00Z', 'INDEPENDENCE_DAY', 0],
    ['2027-06-11T12:00:00Z', 'SHAVUOT', 0],
    ['2026-12-30T22:30:00Z', 'NEW_YEAR', 0],
    ['2026-12-31T22:30:00Z', 'NEW_YEAR', 0],
];
for (const [timestamp, expectedId, expectedDistance] of dateCases) {
    const result = findHoliday(new Date(timestamp), hebcal);
    assert.equal(result?.id ?? null, expectedId, timestamp);
    if (expectedId) assert.equal(result.daysAway, expectedDistance, timestamp);
}
assert.equal(findHoliday(new Date('2026-12-31T16:00:00Z'), null).id, 'NEW_YEAR');
console.log('Checked two playable scores per holiday, calendar dates, and repeat avoidance.');
