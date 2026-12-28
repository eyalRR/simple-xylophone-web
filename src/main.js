import {initCalm} from './worlds/calm.js';
import {SoundEngine} from './audio/sound-engine.js';
import {toggleFullscreenLandscape} from './fullscreen.js';
import {initHolidayPlayer} from './holidays/player.js';
import {initInstrument} from './instrument/index.js';
import {initRecorder} from './recordings/recorder.js';
import {createTransport} from './transport.js';
import {createPerch} from './worlds/perch.js';
import {initWorlds} from './worlds/index.js';
import {initGlass} from './glass.js';
import {initTimeJourney} from './time-journey/index.js';
import {initWorldPicker} from './worlds/picker.js';

initGlass();
const audio = new SoundEngine();
const transport = createTransport();
const stage = document.getElementById('world-stage');
const worlds = initWorlds(stage, () => instrument.resettle(), () => audio.ambiencePosition('sunset'));
// The place is heard from where the player or the film looks, and the film listens ahead.
for (const type of ['valleyview', 'valleylisten']) stage.addEventListener(type, event => {
    audio.moveListener(event.detail, stage.clientWidth/stage.clientHeight, worlds.soundPoint);
}, true);
const ambienceButton = document.getElementById('btn-ambience');
const worldPicker = initWorldPicker(applyWorld);
let instrumentId = 'xylophone';
let labelMode = 'he';
let worldKey = 'bamboo';
let ambienceEnabled = false;
let holiday;
let timeJourney;

const instrument = initInstrument({
    container: document.getElementById('canvas-container'),
    setFlightBand: worlds.setFlightBand,
    water: worlds,
    instrument: instrumentId,
    labelMode,
    onStrike(note) {
        holiday?.cancelAutoplay();
        recorder.capture(note.id, instrumentId);
        audio.playNote(note.freq, note.pan);
        animateNote(note);
    },
    onGesture: (id, separate) => calm.listen(id, separate),
    onWater(x, y) {
        if (worlds.ripple(x, y, 1)) audio.splash(x / innerWidth * 1.4 - .7, y / innerHeight);
        calm.surface();
    },
    onCrossWater: sinking => audio.crossWater(sinking),
    unlockAudio: () => { void audio.resume().catch(() => {}); },
});
worlds.visit(createPerch(document.body, instrument.perch));
// Every sounding bar, live or played back, moves the water under it. Higher notes make shorter waves.
function animateNote(note, voice) {
    instrument.animateNote(note);
    const spot = instrument.place(note);
    if (spot) {
        worlds.ripple(spot.x, spot.y, (note.freq / 261.63) ** .5);
        timeJourney?.onNoteVisual(spot, voice ?? instrumentId);
    }
    if (note.id === 'C6') worlds.startle();
}
// Phones only allow audio once a touch ends (touchend/pointerup), not on pointerdown, so the
// first tap's unlock above is refused. Keep asking on release until the context runs; the
// first note, already queued, then sounds as the finger lifts instead of being lost.
const releaseEvents = ['pointerup', 'touchend', 'click', 'keydown'];
function unlockOnRelease() {
    audio.resume().then(() => {
        for (const type of releaseEvents) document.removeEventListener(type, unlockOnRelease, true);
    }).catch(() => {});
}
for (const type of releaseEvents) document.addEventListener(type, unlockOnRelease, true);
const recorder = initRecorder({audio, transport, animateNote});

const calm = initCalm({
    instrument, transport, audio, setAmbience, worlds,
    hasSound: () => ambienceEnabled,
    currentWorld: () => worldKey,
    switchWorld: (key, direction) => applyWorld(key, {direction, crossfade: true}),
});
document.getElementById('calm-sound').append(ambienceButton.querySelector('svg').cloneNode(true));

function setAmbience(enabled, timing) {
    ambienceEnabled = enabled;
    document.getElementById('calm-sound').setAttribute('aria-pressed', String(enabled));
    ambienceButton.setAttribute('aria-pressed', String(enabled));
    audio.setAmbience(worldKey, enabled, () => setAmbience(false),
        worldKey === 'sunset' ? {...timing, from: worlds.surfTime()} : timing);
}

// From calm mode the landscape slides in from a side and its sound crossfades.
function applyWorld(key, {direction, crossfade} = {}) {
    if (key === worldKey && crossfade) return;
    worldKey = key;
    void worlds.setWorld(key, direction);
    instrument.setWorld(key);
    worldPicker.update(key);
    setAmbience(ambienceEnabled, crossfade ? {fall: 1.2, rise: 1.6} : undefined);
}

function setInstrument(nextId) {
    if (nextId === instrumentId) return;
    instrumentId = nextId;
    audio.setInstrument(instrumentId);
    recorder.instrumentChanged();
    document.getElementById('inst-label').textContent = instrumentId === 'metallophone' ? 'מטלופון' : 'קסילופון';
    instrument.update(instrumentId, labelMode);
}

document.getElementById('btn-instrument').addEventListener('click', () => {
    setInstrument(instrumentId === 'metallophone' ? 'xylophone' : 'metallophone');
});

document.getElementById('btn-labels').addEventListener('click', () => {
    const order = ['he', 'en', 'off'];
    const labels = {he: 'דו-רה-מי', en: 'C-D-E', off: 'נקי'};
    labelMode = order[(order.indexOf(labelMode) + 1) % order.length];
    document.getElementById('calm-hint').classList.toggle('pitch-names', labelMode === 'en');
    document.getElementById('labels-text').textContent = labels[labelMode];
    instrument.update(instrumentId, labelMode);
});

ambienceButton.addEventListener('click', () => setAmbience(!ambienceEnabled));
document.getElementById('btn-fullscreen').addEventListener('click', () => toggleFullscreenLandscape(instrument.resize));
document.addEventListener('fullscreenchange', instrument.resize);
window.visualViewport?.addEventListener('resize', instrument.resize);
window.addEventListener('resize', () => {
    instrument.resize();
    setTimeout(instrument.resize, 180);
});
window.addEventListener('orientationchange', () => {
    setTimeout(instrument.resize, 150);
    setTimeout(instrument.resize, 400);
});

applyWorld(worldKey);
instrument.resize();
holiday = initHolidayPlayer({audio, transport, animateNote});
timeJourney = initTimeJourney({
    stage,
    audio,
    transport,
    worlds,
    instrument,
    animateNote,
    applyWorld,
    setInstrument,
    getState: () => ({worldKey, instrumentId}),
});
