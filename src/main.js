import {SoundEngine} from './audio/sound-engine.js';
import {toggleFullscreenLandscape} from './fullscreen.js';
import {initHolidayPlayer} from './holidays/player.js';
import {initInstrument} from './instrument/index.js';
import {initRecorder} from './recordings/recorder.js';
import {createTransport} from './transport.js';
import {initWorlds} from './worlds/index.js';

const audio = new SoundEngine();
const transport = createTransport();
const worlds = initWorlds(document.getElementById('world-stage'));
const ambienceButton = document.getElementById('btn-ambience');
const worldButtons = document.querySelectorAll('.env-btn');
let instrumentId = 'xylophone';
let labelMode = 'he';
let worldKey = 'bamboo';
let ambienceEnabled = false;

const instrument = initInstrument({
    container: document.getElementById('canvas-container'),
    instrument: instrumentId,
    labelMode,
    onStrike(note) {
        recorder.capture(note.id, instrumentId);
        audio.playNote(note.freq, note.pan);
        instrument.animateNote(note);
    },
    unlockAudio: () => { void audio.resume().catch(() => {}); },
});
const recorder = initRecorder({audio, transport, animateNote: instrument.animateNote});

function setAmbience(enabled) {
    ambienceEnabled = enabled;
    ambienceButton.setAttribute('aria-pressed', String(enabled));
    audio.setAmbience(worldKey, enabled, () => setAmbience(false));
}

function applyWorld(key) {
    worldKey = key;
    void worlds.setWorld(key);
    instrument.setWorld(key);
    for (const button of worldButtons) {
        const selected = button.dataset.env === key;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
    }
    setAmbience(ambienceEnabled);
}

document.getElementById('btn-instrument').addEventListener('click', () => {
    instrumentId = instrumentId === 'metallophone' ? 'xylophone' : 'metallophone';
    audio.setInstrument(instrumentId);
    recorder.instrumentChanged();
    document.getElementById('inst-label').textContent = instrumentId === 'metallophone' ? 'מטלופון' : 'קסילופון';
    instrument.update(instrumentId, labelMode);
});

for (const button of worldButtons) {
    button.addEventListener('click', () => applyWorld(button.dataset.env));
}

document.getElementById('btn-labels').addEventListener('click', () => {
    const order = ['he', 'en', 'off'];
    const labels = {he: 'דו-רה-מי', en: 'C-D-E', off: 'נקי'};
    labelMode = order[(order.indexOf(labelMode) + 1) % order.length];
    document.getElementById('labels-text').textContent = labels[labelMode];
    instrument.update(instrumentId, labelMode);
});

ambienceButton.addEventListener('click', () => setAmbience(!ambienceEnabled));
document.getElementById('btn-fullscreen').addEventListener('click', () => toggleFullscreenLandscape(instrument.resize));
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
initHolidayPlayer({audio, transport, animateNote: instrument.animateNote});
