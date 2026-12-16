import {NOTES_BY_PITCH} from '../instrument/notes.js';
import {decodeTake, TAKE_PREFIX} from './storage.js';

export function initRecorder({audio, transport, animateNote}) {
    const takes = new Map();
    const unsaved = new Set();
    const button = document.getElementById('record-toggle');
    const label = document.getElementById('record-label');
    const time = document.getElementById('record-time');
    const dialog = document.getElementById('record-dialog');
    const list = document.getElementById('record-list');
    const status = document.getElementById('record-status');
    const libraryStatus = document.getElementById('record-library-status');
    const formatDate = new Intl.DateTimeFormat('he-IL', {day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
    let captureSession, replay, statusTimer;

    function formatTime(ms) {
        const seconds = Math.floor(ms / 1000);
        return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }

    function readTake(key, json) {
        const take = decodeTake(key, json);
        if (take) takes.set(take.id, take);
    }

    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key?.startsWith(TAKE_PREFIX)) readTake(key, localStorage.getItem(key));
        }
    } catch { /* In private browsing, recordings can still live in memory. */ }

    function announce(message, persistent = false) {
        clearTimeout(statusTimer);
        status.toggleAttribute('data-persistent', persistent);
        status.textContent = message;
        libraryStatus.textContent = message;
        if (!persistent) statusTimer = setTimeout(() => { status.textContent = ''; }, 4000);
    }

    function save(take) {
        try {
            localStorage.setItem(TAKE_PREFIX + take.id, JSON.stringify(take));
            unsaved.delete(take.id);
            announce('ההקלטה נשמרה במכשיר.');
        } catch {
            unsaved.add(take.id);
            announce('אין מקום או גישה לאחסון. ההקלטה זמינה בלשונית הזו בלבד.', true);
        }
    }

    function drawControls() {
        const capturing = Boolean(captureSession);
        button.dataset.mode = capturing ? 'capturing' : replay ? 'playing' : 'idle';
        label.textContent = capturing ? 'סיום ושמירה' : replay ? 'עצירת השמעה' : 'הקלטה';
        button.setAttribute('aria-label', capturing ? 'סיום ושמירת ההקלטה' : replay ? 'עצירת השמעת ההקלטה' : 'התחלת הקלטה');
        time.hidden = !capturing;
        if (capturing) time.textContent = formatTime(performance.now() - captureSession.start);
    }

    function finishCapture() {
        if (!captureSession) return;
        const {take, start, timer} = captureSession;
        clearInterval(timer);
        captureSession = null;
        transport.release('recording');
        if (take.notes.length) {
            take.duration = Math.round(performance.now() - start);
            takes.set(take.id, take);
            save(take);
        } else {
            announce('ההקלטה הסתיימה בלי תווים.');
        }
        drawControls();
    }

    function stopReplay() {
        if (!replay) return;
        clearTimeout(replay.timer);
        replay.output?.disconnect();
        replay = null;
        transport.release('recording');
        drawControls();
    }

    function stopRecording() {
        finishCapture();
        stopReplay();
    }

    function claimTransport() {
        transport.claim('recording', stopRecording);
    }

    function beginCapture() {
        claimTransport();
        const id = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2);
        const take = {id, created: Date.now(), duration: 0, notes: []};
        captureSession = {take, start: performance.now(), timer: setInterval(drawControls, 500)};
        announce('ההקלטה התחילה. אפשר לנגן.');
        drawControls();
    }

    function capture(pitch, instrument) {
        if (!captureSession || !NOTES_BY_PITCH.has(pitch)) return;
        captureSession.take.notes.push([Math.round(performance.now() - captureSession.start), pitch, instrument]);
    }

    async function play(take) {
        finishCapture();
        stopReplay();
        claimTransport();
        const current = replay = {takeId: take.id};
        drawControls();
        try {
            await audio.resume();
            if (replay !== current) return;
            current.output = audio.createReplayOutput();
            const beginning = audio.currentTime + .04;
            let soundIndex = 0, visualIndex = 0, tailEnd = beginning + take.duration / 1000;
            function tick() {
                const now = audio.currentTime;
                while (soundIndex < take.notes.length && beginning + take.notes[soundIndex][0] / 1000 <= now + 1.2) {
                    const [ms, pitch] = take.notes[soundIndex++];
                    const at = beginning + ms / 1000;
                    if (at < now - 1.2) continue;
                    const note = NOTES_BY_PITCH.get(pitch);
                    current.output.playNote(note.freq, note.pan, Math.max(at, now));
                    tailEnd = Math.max(tailEnd, at + 3);
                }
                while (visualIndex < take.notes.length && beginning + take.notes[visualIndex][0] / 1000 <= now) {
                    const [ms, pitch] = take.notes[visualIndex++];
                    if (beginning + ms / 1000 >= now - .12) animateNote(NOTES_BY_PITCH.get(pitch));
                }
                if (now >= tailEnd && soundIndex === take.notes.length) stopReplay();
                else current.timer = setTimeout(tick, 30);
            }
            current.instrumentChanged = () => {
                clearTimeout(current.timer);
                current.output.disconnect();
                current.output = audio.createReplayOutput();
                const elapsed = (audio.currentTime - beginning) * 1000;
                // Only requeue future strikes already scheduled with the old voice.
                while (soundIndex > 0 && take.notes[soundIndex - 1][0] > elapsed) soundIndex--;
                tick();
            };
            tick();
        } catch {
            if (replay === current) {
                stopReplay();
                announce('לא ניתן להשמיע את ההקלטה כרגע.');
            }
        }
    }

    function action(text, className, onClick) {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = className;
        element.textContent = text;
        element.addEventListener('click', onClick);
        return element;
    }

    function drawLibrary() {
        list.replaceChildren();
        document.getElementById('record-empty').hidden = takes.size > 0;
        const ordered = [...takes.values()].sort((a, b) => b.created - a.created);
        for (const take of ordered) {
            const row = document.createElement('li');
            const info = document.createElement('div');
            info.className = 'rec-take-info';
            const date = document.createElement('strong');
            date.textContent = formatDate.format(take.created);
            const meta = document.createElement('small');
            meta.textContent = formatTime(take.duration) + ' · ' + take.notes.length + ' תווים';
            info.append(date, meta);
            const listen = action('▶', 'rec-play', () => { dialog.close(); void play(take); });
            listen.setAttribute('aria-label', 'השמעת ההקלטה מ־' + date.textContent);
            const remove = action('מחיקה', 'rec-delete', () => {
                if (!unsaved.has(take.id)) {
                    try { localStorage.removeItem(TAKE_PREFIX + take.id); }
                    catch { announce('לא ניתן למחוק את ההקלטה מהאחסון.'); return; }
                }
                takes.delete(take.id);
                unsaved.delete(take.id);
                if (replay?.takeId === take.id) stopReplay();
                announce('ההקלטה נמחקה.');
                drawLibrary();
                (list.querySelector('button') ?? dialog.querySelector('.rec-close')).focus();
            });
            remove.setAttribute('aria-label', 'מחיקת ההקלטה מ־' + date.textContent);
            row.append(listen, info);
            if (unsaved.has(take.id)) {
                row.append(action('ניסיון שמירה', 'rec-retry', () => { save(take); drawLibrary(); }));
            }
            row.append(remove);
            list.append(row);
        }
    }

    button.addEventListener('click', () => {
        if (captureSession) finishCapture();
        else if (replay) stopReplay();
        else beginCapture();
    });
    document.getElementById('record-library').addEventListener('click', () => {
        libraryStatus.textContent = '';
        drawLibrary();
        dialog.showModal();
    });
    dialog.querySelector('.rec-close').addEventListener('click', () => dialog.close());
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopRecording();
    });
    window.addEventListener('pagehide', finishCapture);
    window.addEventListener('storage', event => {
        if (event.storageArea !== localStorage) return;
        if (event.key === null) {
            for (const id of takes.keys()) if (!unsaved.has(id)) takes.delete(id);
        } else if (event.key.startsWith(TAKE_PREFIX)) {
            if (event.newValue === null) takes.delete(event.key.slice(TAKE_PREFIX.length));
            else readTake(event.key, event.newValue);
        } else return;
        if (dialog.open) drawLibrary();
    });

    drawControls();
    return {capture, instrumentChanged: () => replay?.instrumentChanged?.()};
}
