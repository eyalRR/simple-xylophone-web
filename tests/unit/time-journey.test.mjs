import assert from 'node:assert/strict';
import {NOTES} from '../../src/instrument/notes.js';
import {ERAS, ERAS_BY_ID, SIGNATURE_MOTIF, getEra} from '../../src/time-journey/eras.js';

const validPitches = new Set(NOTES.map(note => note.id));
const validInstruments = new Set(['xylophone', 'metallophone', 'duet']);
const validVoices = new Set(['xylophone', 'metallophone']);
const validWorlds = new Set(['bamboo', 'sunset', 'alpine', 'sakura']);
const validHighlights = new Set(['none', 'subtle', 'glow']);

// Validate signature motif
assert.equal(SIGNATURE_MOTIF.length, 4);
let prevMotifBeat = -1;
for (const [pitch, beat, length, velocity] of SIGNATURE_MOTIF) {
    assert(validPitches.has(pitch), `SIGNATURE_MOTIF invalid pitch: ${pitch}`);
    assert(beat >= 0 && beat >= prevMotifBeat && length > 0, 'SIGNATURE_MOTIF invalid timing');
    assert(velocity > 0 && velocity <= 1, 'SIGNATURE_MOTIF invalid velocity');
    prevMotifBeat = beat;
}

// Validate 8 eras and lookup helpers
assert.equal(ERAS.length, 8);
assert.equal(ERAS_BY_ID.size, 8);
assert.equal(getEra('non-existent'), null);

const seenIds = new Set();
for (const era of ERAS) {
    assert(!seenIds.has(era.id), `Duplicate era id: ${era.id}`);
    seenIds.add(era.id);
    assert.equal(getEra(era.id), era);

    // Identity & lore
    assert(era.yearLabel && era.title && era.tagline && era.musicalSecret, era.id);

    // Musical contract
    assert(validInstruments.has(era.instrument), `${era.id}: invalid instrument ${era.instrument}`);
    assert(era.bpm > 40 && era.bpm < 200, `${era.id}: bpm out of range`);
    assert(Array.isArray(era.timeSignature) && era.timeSignature.length === 2, era.id);
    assert(era.loopBeats > 0, era.id);
    assert(Array.isArray(era.scale) && era.scale.length >= 5, era.id);
    const scaleSet = new Set(era.scale);
    assert(scaleSet.has(era.rootNote), `${era.id}: rootNote ${era.rootNote} not in scale`);
    for (const pitch of era.scale) {
        assert(validPitches.has(pitch), `${era.id}: invalid scale pitch ${pitch}`);
    }

    // Score notes
    assert(era.notes.length >= 16, `${era.id}: score too short`);
    let previousBeat = -1;
    let duetVoices = new Set();
    for (const tuple of era.notes) {
        const [pitch, beat, length, velocity, voice] = tuple;
        assert(validPitches.has(pitch), `${era.id}: invalid note pitch ${pitch}`);
        assert(beat >= 0 && beat < era.loopBeats, `${era.id}: beat ${beat} outside loopBeats`);
        assert(beat >= previousBeat, `${era.id}: unsorted beat ${beat} < ${previousBeat}`);
        assert(length > 0, `${era.id}: invalid length ${length}`);
        assert(velocity > 0 && velocity <= 1, `${era.id}: invalid velocity ${velocity}`);
        if (era.instrument === 'duet') {
            assert(validVoices.has(voice), `${era.id}: duet note missing valid voice`);
            duetVoices.add(voice);
        } else {
            assert.equal(voice, undefined, `${era.id}: single-instrument note should not set voice`);
        }
        previousBeat = beat;
    }
    if (era.instrument === 'duet') {
        assert.equal(duetVoices.size, 2, `${era.id}: duet era must use both xylophone and metallophone`);
    }

    // Audio profile
    const {roomSend, roomDecay, brightness, vibrato, swing} = era.audioProfile;
    assert(roomSend >= 0 && roomSend <= 1, era.id);
    assert(roomDecay > 0, era.id);
    assert(brightness >= 0 && brightness <= 1, era.id);
    assert(vibrato.depth >= 0 && vibrato.rate >= 0, era.id);
    assert(swing >= 0 && swing <= 0.5, era.id);

    // Visual profile
    const {suggestedWorld, atmosphereTint, reflectionLayer, reflectionOpacity, rippleReveal, rippleColor, rippleSpeed} = era.visualProfile;
    assert(validWorlds.has(suggestedWorld), `${era.id}: invalid world ${suggestedWorld}`);
    assert(atmosphereTint && reflectionLayer && rippleColor, era.id);
    assert(reflectionOpacity >= 0 && reflectionOpacity <= 1, era.id);
    assert(rippleReveal >= 0 && rippleReveal <= 1, era.id);
    assert(rippleSpeed > 0, era.id);

    // Highlight & accent
    assert(validHighlights.has(era.highlightMode), era.id);
    assert(era.accentColor, era.id);
}

console.log(`Checked all ${ERAS.length} time-journey eras, scales, profiles, and playable scores.`);
