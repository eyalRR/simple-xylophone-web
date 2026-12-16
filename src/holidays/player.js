import {NOTES_BY_PITCH} from '../instrument/notes.js';
import {drawHolidayArtwork} from './artwork.js';
import {findHoliday} from './calendar.js';
import {HOLIDAY_SONGS, pickHolidaySong} from './catalog.js';

export function initHolidayPlayer({audio, transport, animateNote}) {
    const player = document.getElementById('holiday-player');
    const play = document.getElementById('holiday-play');
    const status = document.getElementById('holiday-status');
    const dialog = document.getElementById('holiday-dialog');
    const list = document.getElementById('holiday-song-list');
    const counter = document.getElementById('holiday-countdown');
    const number = counter.querySelector('span');
    const lastByHoliday = new Map();
    let holiday;
    let current;
    let running = false;
    let pending = false;
    let needsTap = false;
    let session = 0;
    let timer;
    let output;
    let origin;
    let offset = 0;

    function lastSong(id) {
        if (lastByHoliday.has(id)) return lastByHoliday.get(id);
        try {
            return localStorage.getItem('xylophone:last-holiday-song:' + id);
        } catch {
            return null;
        }
    }

    function remember(id, songId) {
        lastByHoliday.set(id, songId);
        try {
            localStorage.setItem('xylophone:last-holiday-song:' + id, songId);
        } catch {
            // An unavailable store still allows repeat avoidance in this session.
        }
    }

    function renderTransport() {
        player.hidden = !holiday;
        play.dataset.state = pending || running ? 'playing' : 'idle';
        play.setAttribute('aria-label', pending || running ? 'השהיית השיר' : current ? 'המשך השיר' : 'נגן שיר חג');
        player.querySelector('.picker-caption').textContent = needsTap ? 'לחצו ▶ לנגינה' : 'שיר החג';
        if (needsTap) play.setAttribute('aria-label', 'נגן עכשיו את שיר החג');
        play.title = play.getAttribute('aria-label');
        status.textContent = current?.song.title ?? (holiday ? (HOLIDAY_SONGS[holiday.id].songs.find(song => song.id === list.querySelector('input:checked')?.value)?.title ?? 'שירי ' + HOLIDAY_SONGS[holiday.id].label) : '');
    }

    function showCount(value) {
        counter.hidden = !value;
        if (value && number.textContent !== String(value)) {
            number.textContent = String(value);
            counter.dataset.beat = String(value);
        }
    }

    function pause() {
        if (running && origin !== undefined) offset = Math.max(0, audio.currentTime - origin);
        session++;
        pending = false;
        running = false;
        transport.release('holiday');
        origin = undefined;
        clearTimeout(timer);
        output?.disconnect();
        output = null;
        showCount(0);
        renderTransport();
    }

    function reset() {
        pause();
        needsTap = false;
        current = null;
        offset = 0;
        renderTransport();
    }

    function waitForTap() {
        // The initial delay has already elapsed. Play immediately on the next explicit request.
        needsTap = true;
        pause();
        offset = 3;
    }

    async function resume(automatic = false) {
        if (!current || running) return;
        const token = ++session;
        const {events, song} = current;
        needsTap = false;
        running = true;
        transport.claim('holiday', pause);
        renderTransport();
        try {
            if (automatic) {
                // A blocked resume can stay pending until the next gesture. Never start a stale song.
                const allowed = await Promise.race([
                    audio.resume().then(() => true),
                    new Promise(resolve => setTimeout(() => resolve(false), 300)),
                ]);
                if (token !== session) return;
                if (!allowed) return waitForTap();
                pending = false;
                offset = 3;
            } else await audio.resume();
        } catch {
            if (automatic && token === session) return waitForTap();
            if (token === session) {
                pause();
                status.textContent = 'האודיו אינו זמין';
            }
            return;
        }
        if (token !== session) return;
        output = audio.createScoreOutput();
        origin = audio.currentTime - offset;
        let soundIndex = events.findIndex(note => note.time >= offset);
        if (soundIndex === -1) soundIndex = events.length;
        let visualIndex = soundIndex;

        function tick() {
            if (token !== session) return;
            const now = audio.currentTime - origin;
            const count = Math.max(0, Math.ceil(3 - now));
            showCount(count);
            if (!count && !current.remembered) {
                remember(holiday.id, song.id);
                current.remembered = true;
            }
            while (soundIndex < events.length && events[soundIndex].time <= now + 1) {
                const note = events[soundIndex++];
                if (note.pitch && note.time >= now - 0.12) {
                    output.playNote(note.pitch.freq, note.pitch.pan, {
                        time: origin + Math.max(note.time, now),
                        duration: note.duration, velocity: note.velocity,
                    });
                }
            }
            while (visualIndex < events.length && events[visualIndex].time <= now) {
                const note = events[visualIndex++];
                if (note.pitch && note.time >= now - 0.12) animateNote(note.pitch);
            }
            if (now >= current.end) reset();
            else timer = setTimeout(tick, 30);
        }
        tick();
    }

    function start(song, automatic = false) {
        reset();
        const beatLength = 60 / song.bpm;
        const events = song.notes.map(([pitch, beat, duration, velocity]) => ({
            pitch: NOTES_BY_PITCH.get(pitch), time: 3 + beat * beatLength,
            duration: Math.max(0.05, duration * beatLength), velocity,
        }));
        current = {song, events, end: Math.max(...events.map(note => note.time + note.duration))};
        if (!automatic) return void resume();
        pending = true;
        transport.claim('holiday', pause);
        renderTransport();
        timer = setTimeout(() => {
            if (!refreshCalendar() && !document.hidden) void resume(true);
        }, 3000);
    }

    function openPicker() {
        if (!holiday || dialog.open) return;
        const group = HOLIDAY_SONGS[holiday.id];
        drawHolidayArtwork(document.getElementById('holiday-art'), holiday.id);
        const selected = list.querySelector('input:checked')?.value;
        const suggested = group.songs.find(song => song.id === selected) ?? pickHolidaySong(holiday.id, lastSong(holiday.id));
        const dateLabel = ['היום', 'מחר', 'בעוד יומיים'][holiday.daysAway];
        document.getElementById('holiday-title').textContent = 'שירי ' + group.label;
        document.getElementById('holiday-intro').textContent =
            dateLabel + ' חוגגים ' + group.label + '. מה ננגן יחד?';
        list.replaceChildren(...group.songs.map(song => {
            const label = document.createElement('label');
            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = 'melody';
            radio.value = song.id;
            radio.checked = song.id === suggested?.id;
            const title = document.createElement('span');
            title.textContent = song.title;
            const duration = document.createElement('small');
            const seconds = Math.ceil(Math.max(...song.notes.map(([, beat, length]) => beat + length)) * 60 / song.bpm);
            duration.dir = 'ltr';
            duration.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
            duration.setAttribute('aria-label', seconds + ' שניות');
            label.append(radio, title, duration);
            return label;
        }));
        renderTransport();
        dialog.showModal();
        list.querySelector('input:checked')?.focus({preventScroll: true});
    }

    function refreshCalendar() {
        const next = findHoliday();
        const changed = next?.id !== holiday?.id;
        holiday = next;
        if (changed) {
            reset();
            if (dialog.open) dialog.close();
        }
        renderTransport();
        return changed;
    }

    dialog.querySelector('form').addEventListener('submit', event => {
        if (event.submitter?.value !== 'play') return;
        event.preventDefault();
        if (refreshCalendar() || !holiday) return;
        const id = list.querySelector('input:checked')?.value;
        const song = HOLIDAY_SONGS[holiday.id].songs.find(item => item.id === id);
        if (song) {
            dialog.close();
            start(song);
        }
    });
    document.getElementById('holiday-picker').addEventListener('click', () => {
        if (refreshCalendar() || !holiday) return;
        reset();
        openPicker();
    });
    dialog.addEventListener('close', renderTransport);
    play.addEventListener('click', () => {
        if (refreshCalendar()) return;
        if (pending || running) pause();
        else if (current) void resume();
        else if (holiday) {
            const id = list.querySelector('input:checked')?.value;
            const group = HOLIDAY_SONGS[holiday.id];
            start(group.songs.find(song => song.id === id) ?? pickHolidaySong(holiday.id, lastSong(holiday.id)));
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && (pending || running)) pause();
        if (!document.hidden) refreshCalendar();
    });
    setInterval(() => { if (!document.hidden) refreshCalendar(); }, 60_000);
    refreshCalendar();
    function scheduleWelcome() {
        if (document.hidden) return;
        document.removeEventListener('visibilitychange', scheduleWelcome);
        if (holiday) start(pickHolidaySong(holiday.id, lastSong(holiday.id)), true);
    }
    if (document.hidden) document.addEventListener('visibilitychange', scheduleWelcome);
    else scheduleWelcome();
    return {cancelAutoplay() { if (pending) pause(); }};
}
