import {NOTES_BY_PITCH} from '../instrument/notes.js';
import {ERAS} from './eras.js';
import {createWaterReflection} from './water-reflection.js';

const LOOKAHEAD_MS = 85;
const SCHEDULE_WINDOW = 0.24;
const GLISSANDO_IDS = ['C6', 'A5', 'G5', 'E5', 'D5', 'C5', 'A4', 'G4', 'E4', 'C4'];
const HOME_CHORD_IDS = ['C4', 'G4', 'C5'];

// Short poetic owl whispers per era (3-6 words each, never a wall of text).
const WHISPERS = {
    prehistoric: 'לפני 5,000 שנה · מדורה ומקצב',
    medieval: '1200 · קתדרלה בתוך המים',
    maqam: '1400 · פנסים ומקאם בשקיעה',
    baroque: '1720 · שעון רוקד של באך',
    impressionism: '1895 · ערפל וחבצלות מים',
    swing: '1935 · לילה של סווינג וויברפון',
    minimalism: '1972 · שני לופים זזים בפאזה',
    future: '2080 · עץ ומתכת מדברים',
};

const SHORT_YEARS = {
    prehistoric: '-5000',
    medieval: '1200',
    maqam: '1400',
    baroque: '1720',
    impressionism: '1895',
    swing: '1935',
    minimalism: '1972',
    future: '2080',
};

function formatDuration(ms) {
    const sec = Math.max(1, Math.round(ms / 1000));
    if (sec < 60) return `${sec} שניות`;
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return rem ? `${mins} דקות ו־${rem} שניות` : `${mins} דקות`;
}

export function initTimeJourney({
    stage,
    audio,
    transport,
    worlds,
    instrument,
    animateNote,
    applyWorld,
    setInstrument,
    getState,
}) {
    const toggleBtn = document.getElementById('btn-time-journey');
    const bar = document.getElementById('time-journey-bar');
    const guideBtn = document.getElementById('tj-guide');
    const whisperEl = document.getElementById('tj-whisper');
    const playBtn = document.getElementById('tj-play');
    const exitBtn = document.getElementById('tj-exit');
    const stationsEl = document.getElementById('tj-stations');
    const souvenirToast = document.getElementById('tj-souvenir');
    const souvenirText = document.getElementById('tj-souvenir-text');
    const souvenirKeepBtn = document.getElementById('tj-souvenir-keep');

    const reflection = createWaterReflection(stage, () => worlds.waterline?.() ?? 0.42);
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');

    let active = false;
    let playing = false;
    let eraIndex = 0;
    let keptScaleEra = null;
    let showingSecret = false;

    let enteredAt = 0;
    let visitedEras = new Set();
    let savedWorld = null;
    let savedInstrument = null;

    // Scheduler state
    let output = null;
    let timer = 0;
    let entryTimer = 0;
    let advanceTimer = 0;
    let progressRaf = 0;
    let whisperTimer = 0;
    let toastTimer = 0;
    let visualTimers = [];
    let loopStartTime = 0;
    let nextNoteIdx = 0;
    let session = 0;

    // Build 8 minimalist glowing pearls in the floating ribbon
    const stationButtons = ERAS.map((era, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tj-pearl';
        btn.dataset.eraId = era.id;
        btn.setAttribute('aria-label', `${era.yearLabel} · ${era.title}`);
        btn.title = `${era.yearLabel} · ${era.title}`;
        btn.innerHTML = `<span class="tj-pearl-label">${SHORT_YEARS[era.id] ?? era.yearLabel}</span>`;
        btn.addEventListener('click', () => selectEra(index, {preserveBeat: false}));
        stationsEl.append(btn);
        return btn;
    });

    function clearVisualTimers() {
        for (const id of visualTimers) clearTimeout(id);
        visualTimers = [];
    }

    function currentEra() {
        return ERAS[eraIndex];
    }

    function hopGuide() {
        if (quiet.matches) return;
        guideBtn.classList.remove('hop');
        void guideBtn.offsetWidth;
        guideBtn.classList.add('hop');
    }

    function whisper(text, durationMs = 4600) {
        clearTimeout(whisperTimer);
        whisperEl.textContent = text;
        whisperEl.classList.add('visible');
        if (durationMs > 0) {
            whisperTimer = setTimeout(() => {
                whisperEl.classList.remove('visible');
            }, durationMs);
        }
    }

    function applyScaleHighlight(era) {
        if (!era) {
            instrument.setScaleHighlight(null);
            return;
        }
        instrument.setScaleHighlight({
            scale: era.scale,
            rootNote: era.rootNote,
            mode: era.highlightMode,
            accentColor: era.accentColor,
        });
    }

    function render() {
        const era = currentEra();
        bar.hidden = !active;
        document.body.classList.toggle('time-journey-active', active);
        toggleBtn.setAttribute('aria-pressed', String(active));
        bar.style.setProperty('--era-accent', era.accentColor);

        playBtn.dataset.state = playing ? 'playing' : 'idle';
        playBtn.setAttribute('aria-label', playing ? 'השהיית המסע' : 'המשך המסע');
        playBtn.title = playing ? 'השהיה' : 'המשך';

        stationButtons.forEach((btn, idx) => {
            const isCurrent = idx === eraIndex;
            btn.classList.toggle('active', isCurrent);
            if (!isCurrent) btn.style.setProperty('--era-progress', '0%');
            if (isCurrent) btn.setAttribute('aria-current', 'step');
            else btn.removeAttribute('aria-current');
        });
    }

    function updateProgress() {
        progressRaf = 0;
        if (!active || !playing) return;
        const era = currentEra();
        const loopDur = (era.loopBeats * 60) / era.bpm;
        const elapsed = Math.max(0, audio.currentTime - loopStartTime);
        const pct = Math.min(100, ((elapsed % loopDur) / loopDur) * 100);
        stationButtons[eraIndex]?.style.setProperty('--era-progress', `${pct.toFixed(1)}%`);
        progressRaf = requestAnimationFrame(updateProgress);
    }

    function pausePlayback({release = true} = {}) {
        session++;
        playing = false;
        clearTimeout(timer);
        clearTimeout(entryTimer);
        clearTimeout(advanceTimer);
        cancelAnimationFrame(progressRaf);
        timer = 0;
        entryTimer = 0;
        advanceTimer = 0;
        progressRaf = 0;
        clearVisualTimers();
        output?.disconnect();
        output = null;
        if (release) transport.release('time-journey');
        render();
    }

    function scheduleTick(mySession) {
        if (!playing || mySession !== session || !output) return;
        const era = currentEra();
        const secPerBeat = 60 / era.bpm;
        const loopDur = era.loopBeats * secPerBeat;
        const now = audio.currentTime;
        const horizon = now + SCHEDULE_WINDOW;

        while (true) {
            if (nextNoteIdx >= era.notes.length) {
                const remainingMs = Math.max(80, (loopStartTime + loopDur - now) * 1000);
                clearTimeout(advanceTimer);
                advanceTimer = setTimeout(() => {
                    if (mySession !== session || !playing || !active) return;
                    if (eraIndex < ERAS.length - 1) {
                        eraIndex++;
                        applyEra(currentEra(), {preserveBeat: false});
                        void startPlayback({fromBeat: 0});
                    } else {
                        exit();
                    }
                }, remainingMs);
                return;
            }
            const [pitch, startBeat, durBeats, velocity, voice] = era.notes[nextNoteIdx];
            const when = loopStartTime + startBeat * secPerBeat;
            if (when > horizon) break;

            nextNoteIdx++;
            if (when < now - 0.04) continue;

            const note = NOTES_BY_PITCH.get(pitch);
            if (!note) continue;
            const noteInstrument = era.instrument === 'duet'
                ? (voice || 'xylophone')
                : era.instrument;

            output.playNote(note.freq, note.pan, {
                time: when,
                duration: Math.max(0.18, durBeats * secPerBeat),
                velocity,
                instrument: noteInstrument,
            });

            const delayMs = Math.max(0, (when - now) * 1000);
            const visId = setTimeout(() => {
                if (mySession !== session || !playing) return;
                animateNote(note, noteInstrument);
            }, delayMs);
            visualTimers.push(visId);
        }

        if (visualTimers.length > 96) visualTimers = visualTimers.slice(-48);
        timer = setTimeout(() => scheduleTick(mySession), LOOKAHEAD_MS);
    }

    async function startPlayback({fromBeat = 0} = {}) {
        try {
            await audio.resume();
        } catch {
            return;
        }
        if (!active) return;

        transport.claim('time-journey', () => pausePlayback({release: false}));
        session++;
        const mySession = session;
        clearTimeout(timer);
        clearTimeout(advanceTimer);
        cancelAnimationFrame(progressRaf);
        clearVisualTimers();
        output?.disconnect();
        output = audio.createEraScoreOutput();
        if (!output) return;

        const era = currentEra();
        const secPerBeat = 60 / era.bpm;
        const wrappedBeat = ((fromBeat % era.loopBeats) + era.loopBeats) % era.loopBeats;
        loopStartTime = audio.currentTime + 0.04 - wrappedBeat * secPerBeat;
        nextNoteIdx = era.notes.findIndex(([, beat]) => beat >= wrappedBeat - 0.001);
        if (nextNoteIdx < 0) {
            loopStartTime += era.loopBeats * secPerBeat;
            nextNoteIdx = 0;
        }

        playing = true;
        render();
        scheduleTick(mySession);
        if (!quiet.matches) progressRaf = requestAnimationFrame(updateProgress);
    }

    function currentRelativeBeat() {
        if (!playing) return 0;
        const era = currentEra();
        const secPerBeat = 60 / era.bpm;
        const elapsed = Math.max(0, audio.currentTime - loopStartTime);
        return (elapsed / secPerBeat) % era.loopBeats;
    }

    function applyEra(era, {isEntry = false, preserveBeat = false} = {}) {
        const beatToKeep = preserveBeat ? currentRelativeBeat() : 0;
        visitedEras.add(era.id);

        audio.setEraProfile(era.audioProfile);
        setInstrument(era.instrument === 'duet' ? 'metallophone' : era.instrument);

        if (era.visualProfile.suggestedWorld !== getState().worldKey) {
            applyWorld(era.visualProfile.suggestedWorld, {crossfade: true});
        }

        if (isEntry) reflection.triggerEntry(era);
        else reflection.setEra(era);

        applyScaleHighlight(era);
        render();
        hopGuide();
        // Keep the user's expanded/collapsed preference across era transitions!
        if (showingSecret) {
            whisper(`${era.yearLabel} · ${era.title} — ${era.musicalSecret}`, 0);
        } else {
            whisper(WHISPERS[era.id] ?? `${era.yearLabel} · ${era.title}`);
        }

        if (preserveBeat && playing) {
            const nextBeat = Math.ceil(beatToKeep);
            void startPlayback({fromBeat: nextBeat >= era.loopBeats ? 0 : nextBeat});
        }
    }

    function selectEra(index, {preserveBeat = false} = {}) {
        const next = (index + ERAS.length) % ERAS.length;
        eraIndex = next;
        applyEra(currentEra(), {preserveBeat});
        if (playing) void startPlayback({fromBeat: 0});
    }

    function hideSouvenirToast() {
        clearTimeout(toastTimer);
        souvenirToast.hidden = true;
    }

    async function enter() {
        if (active) return;
        hideSouvenirToast();
        keptScaleEra = null;

        const state = getState();
        savedWorld = state.worldKey;
        savedInstrument = state.instrumentId;
        enteredAt = Date.now();
        visitedEras = new Set();
        eraIndex = 0;
        showingSecret = false;
        active = true;

        try {
            await audio.resume();
        } catch {
            // Audio wakes on next tap if blocked.
        }

        const firstEra = currentEra();
        reflection.preload(ERAS);
        applyEra(firstEra, {isEntry: true});

        const glissNotes = GLISSANDO_IDS.map(id => NOTES_BY_PITCH.get(id)).filter(Boolean);
        audio.playRewindGlissando(glissNotes);
        glissNotes.forEach((note, i) => {
            const id = setTimeout(() => {
                if (!active) return;
                instrument.animateNote(note);
                const spot = instrument.place(note);
                if (spot) reflection.pulse(spot.x, spot.y, 'metallophone');
            }, i * 45);
            visualTimers.push(id);
        });

        entryTimer = setTimeout(() => {
            if (active) void startPlayback({fromBeat: 0});
        }, quiet.matches ? 120 : 560);
    }

    function exit() {
        if (!active) return;
        const lastEra = currentEra();
        const elapsedMs = Date.now() - enteredAt;
        const visitedCount = visitedEras.size;

        clearTimeout(whisperTimer);
        whisperEl.classList.remove('visible');
        pausePlayback();
        active = false;
        render();

        const homeNotes = HOME_CHORD_IDS.map(id => NOTES_BY_PITCH.get(id)).filter(Boolean);
        audio.playHomeChord(homeNotes);
        audio.setSouvenir(lastEra.audioProfile);
        reflection.triggerExit(lastEra);
        instrument.setScaleHighlight(null);

        if (savedInstrument) setInstrument(savedInstrument);
        if (savedWorld && savedWorld !== getState().worldKey) {
            applyWorld(savedWorld, {crossfade: true});
        }

        const eraSummary = visitedCount > 1
            ? `עברתם ${visitedCount} תקופות ב־${formatDuration(elapsedMs)} · חזרתם להווה`
            : `טעמתם מ${lastEra.title} · חזרתם להווה`;
        souvenirText.textContent = eraSummary;
        souvenirKeepBtn.textContent = `להישאר בסולם ${lastEra.title}`;
        souvenirKeepBtn.dataset.eraId = lastEra.id;
        souvenirToast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { souvenirToast.hidden = true; }, 7500);
    }

    // Clicking the owl hops playfully and toggles persistent expanded explanation vs. fleeting whisper
    guideBtn.addEventListener('click', () => {
        if (!active) return;
        const era = currentEra();
        showingSecret = !showingSecret;
        hopGuide();
        if (showingSecret) {
            whisper(`${era.yearLabel} · ${era.title} — ${era.musicalSecret}`, 0);
        } else {
            whisper(WHISPERS[era.id] ?? era.tagline, 3600);
        }
    });

    toggleBtn.addEventListener('click', () => (active ? exit() : enter()));
    exitBtn.addEventListener('click', exit);
    playBtn.addEventListener('click', () => (playing ? pausePlayback() : startPlayback({fromBeat: currentRelativeBeat()})));

    souvenirKeepBtn.addEventListener('click', () => {
        const era = ERAS.find(item => item.id === souvenirKeepBtn.dataset.eraId);
        if (!era) return;
        keptScaleEra = era;
        applyScaleHighlight(era);
        hideSouvenirToast();
    });

    document.addEventListener('keydown', event => {
        if (!active) return;
        if (event.key === 'Escape') {
            exit();
        } else if (event.key === 'ArrowRight' && document.activeElement?.closest('#time-journey-bar')) {
            selectEra(eraIndex - 1);
        } else if (event.key === 'ArrowLeft' && document.activeElement?.closest('#time-journey-bar')) {
            selectEra(eraIndex + 1);
        }
    });

    render();

    return {
        isActive: () => active,
        enter,
        exit,
        pause: () => pausePlayback(),
        onNoteVisual(spot, voice) {
            if (spot) reflection.pulse(spot.x, spot.y, voice);
        },
        clearKeptScale() {
            if (!active && keptScaleEra) {
                keptScaleEra = null;
                instrument.setScaleHighlight(null);
            }
        },
    };
}
