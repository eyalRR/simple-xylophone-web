'use strict';

function initHolidayPlayer(audio, bars, animateBar) {
    const player = document.getElementById('holiday-player');
    const play = document.getElementById('holiday-play');
    const library = document.getElementById('holiday-library');
    const status = document.getElementById('holiday-status');
    const dialog = document.getElementById('holiday-dialog');
    const holidaySelect = document.getElementById('holiday-select');
    const songSelect = document.getElementById('holiday-song-select');
    const barByPitch = new Map(bars.map(bar => [bar.note.id, bar]));
    const lastByHoliday = new Map();
    const countdownSeconds = 3;
    let playback;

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
            // The in-memory history still works when storage is unavailable.
        }
    }

    function refresh() {
        const holiday = findHoliday();
        play.hidden = !playback && !holiday;
        play.textContent = playback ? 'עצור' : 'נגן שיר חג';
        status.textContent = playback?.countdown
            ? 'מתחילים בעוד ' + playback.countdown
            : playback?.song.title ?? (holiday
            ? HOLIDAY_SONGS[holiday.id].label + (holiday.daysAway ? ' מתקרב' : '')
            : '');
    }

    function stop() {
        if (!playback) return;
        cancelAnimationFrame(playback.frame);
        playback.output?.disconnect();
        playback = null;
        refresh();
    }

    async function start(id, song) {
        if (!song) return;
        stop();
        const ctx = audio.ensureContext();
        if (!ctx) {
            status.textContent = 'האודיו אינו זמין';
            return;
        }

        const current = {song, countdown: countdownSeconds};
        playback = current;
        refresh();
        try {
            if (ctx.state !== 'running') await ctx.resume();
        } catch {
            if (playback === current) {
                stop();
                status.textContent = 'לא ניתן להפעיל את האודיו';
            }
            return;
        }
        if (playback !== current) return;

        const output = current.output = ctx.createGain();
        output.connect(audio.dryBus);
        output.connect(audio.delayL);
        const secondsPerBeat = 60 / song.bpm;
        const beginning = ctx.currentTime + countdownSeconds;
        const events = song.notes.map(([pitch, beat, length, velocity]) => ({
            bar: barByPitch.get(pitch),
            time: beginning + beat * secondsPerBeat,
            duration: Math.max(0.05, length * secondsPerBeat),
            velocity,
        }));
        const end = Math.max(...events.map(note => note.time + note.duration));
        let soundIndex = 0;
        let visualIndex = 0;
        function tick() {
            const now = ctx.currentTime;
            const countdown = Math.max(0, Math.ceil(beginning - now));
            if (current.countdown !== countdown) {
                current.countdown = countdown;
                if (!countdown) remember(id, song.id);
                refresh();
            }
            while (soundIndex < events.length && events[soundIndex].time <= now + 0.12) {
                const note = events[soundIndex++];
                if (note.bar && note.time >= now - 0.12) {
                    audio.playNote(note.bar.note.freq, note.bar.pan, {
                        ...note, output, time: Math.max(note.time, now),
                    });
                }
            }
            while (visualIndex < events.length && events[visualIndex].time <= now) {
                const note = events[visualIndex++];
                if (note.bar && note.time >= now - 0.12) animateBar(note.bar);
            }
            if (now >= end) {
                stop();
            } else {
                current.frame = requestAnimationFrame(tick);
            }
        }
        tick();
    }

    function populateSongs() {
        const options = HOLIDAY_SONGS[holidaySelect.value].songs.map(song =>
            new Option(song.title, song.id)
        );
        songSelect.replaceChildren(new Option('בחירה אקראית', ''), ...options);
    }

    holidaySelect.replaceChildren(...Object.entries(HOLIDAY_SONGS).map(([id, group]) =>
        new Option(group.label, id)
    ));
    holidaySelect.addEventListener('change', populateSongs);
    library.addEventListener('click', () => {
        const holiday = findHoliday();
        if (holiday) holidaySelect.value = holiday.id;
        populateSongs();
        dialog.showModal();
    });
    dialog.querySelector('form').addEventListener('submit', event => {
        if (event.submitter?.value !== 'play') return;
        event.preventDefault();
        dialog.close();
        const id = holidaySelect.value;
        const song = songSelect.value
            ? HOLIDAY_SONGS[id].songs.find(item => item.id === songSelect.value)
            : pickHolidaySong(id, lastSong(id));
        void start(id, song);
    });
    play.addEventListener('click', () => {
        if (playback) {
            stop();
        } else {
            const holiday = findHoliday();
            if (holiday) void start(holiday.id, pickHolidaySong(holiday.id, lastSong(holiday.id)));
            else refresh();
        }
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) refresh();
    });
    setInterval(refresh, 60_000);
    player.hidden = false;
    refresh();
}
