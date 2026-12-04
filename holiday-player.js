'use strict';

function initHolidayPlayer(audio, bars, animateBar) {
    const player = document.getElementById('holiday-player');
    const play = document.getElementById('holiday-play');
    const status = document.getElementById('holiday-status');
    const dialog = document.getElementById('holiday-dialog');
    const list = document.getElementById('holiday-song-list');
    const counter = document.getElementById('holiday-countdown');
    const number = counter.querySelector('span');
    const barByPitch = new Map(bars.map(bar => [bar.note.id, bar]));
    const lastByHoliday = new Map();
    let holiday;
    let current;
    let running = false;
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
        play.dataset.state = running ? 'playing' : 'idle';
        play.setAttribute('aria-label', running ? 'השהיית השיר' : current ? 'המשך השיר' : 'נגן שיר חג');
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
        if (running && origin !== undefined) offset = Math.max(0, current.ctx.currentTime - origin);
        session++;
        running = false;
        origin = undefined;
        clearTimeout(timer);
        output?.disconnect();
        output = null;
        showCount(0);
        renderTransport();
    }

    function reset() {
        pause();
        current = null;
        offset = 0;
        renderTransport();
    }

    async function resume() {
        if (!current || running) return;
        const token = ++session;
        const {ctx, events, song} = current;
        running = true;
        document.dispatchEvent(new CustomEvent('xylophone:transport', {detail: {source: 'holiday'}}));
        renderTransport();
        try {
            if (ctx.state !== 'running') await ctx.resume();
        } catch {
            if (token === session) {
                pause();
                status.textContent = 'האודיו אינו זמין';
            }
            return;
        }
        if (token !== session) return;
        output = audio.createScoreOutput();
        origin = ctx.currentTime - offset;
        let soundIndex = events.findIndex(note => note.time >= offset);
        if (soundIndex === -1) soundIndex = events.length;
        let visualIndex = soundIndex;

        function tick() {
            if (token !== session) return;
            const now = ctx.currentTime - origin;
            const count = Math.max(0, Math.ceil(3 - now));
            showCount(count);
            if (!count && !current.remembered) {
                remember(holiday.id, song.id);
                current.remembered = true;
            }
            while (soundIndex < events.length && events[soundIndex].time <= now + 1) {
                const note = events[soundIndex++];
                if (note.bar && note.time >= now - 0.12) {
                    audio.playScoreNote(note.bar.note.freq, note.bar.pan, {
                        time: origin + Math.max(note.time, now),
                        duration: note.duration, velocity: note.velocity,
                    });
                }
            }
            while (visualIndex < events.length && events[visualIndex].time <= now) {
                const note = events[visualIndex++];
                if (note.bar && note.time >= now - 0.12) animateBar(note.bar);
            }
            if (now >= current.end) reset();
            else timer = setTimeout(tick, 30);
        }
        tick();
    }

    function start(song) {
        reset();
        const ctx = audio.ensureContext();
        if (!ctx) {
            status.textContent = 'האודיו אינו זמין';
            return;
        }
        const beatLength = 60 / song.bpm;
        const events = song.notes.map(([pitch, beat, duration, velocity]) => ({
            bar: barByPitch.get(pitch), time: 3 + beat * beatLength,
            duration: Math.max(0.05, duration * beatLength), velocity,
        }));
        current = {song, ctx, events, end: Math.max(...events.map(note => note.time + note.duration))};
        void resume();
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

    function refreshCalendar(showOnChange = false) {
        const next = findHoliday();
        const changed = next?.id !== holiday?.id;
        holiday = next;
        if (changed) {
            reset();
            if (dialog.open) dialog.close();
            if (showOnChange && !document.hidden) openPicker();
        }
        renderTransport();
        return changed;
    }

    dialog.querySelector('form').addEventListener('submit', event => {
        if (event.submitter?.value !== 'play') return;
        event.preventDefault();
        if (refreshCalendar(true) || !holiday) return;
        const id = list.querySelector('input:checked')?.value;
        const song = HOLIDAY_SONGS[holiday.id].songs.find(item => item.id === id);
        if (song) {
            dialog.close();
            start(song);
        }
    });
    document.getElementById('holiday-picker').addEventListener('click', () => {
        if (refreshCalendar(true) || !holiday) return;
        reset();
        openPicker();
    });
    dialog.addEventListener('close', renderTransport);
    play.addEventListener('click', () => {
        if (refreshCalendar(true)) return;
        if (running) pause();
        else if (current) void resume();
        else if (holiday) {
            const id = list.querySelector('input:checked')?.value;
            const group = HOLIDAY_SONGS[holiday.id];
            start(group.songs.find(song => song.id === id) ?? pickHolidaySong(holiday.id, lastSong(holiday.id)));
        }
    });
    document.addEventListener('xylophone:transport', event => {
        if (event.detail?.source === 'recording' && running) pause();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && running) pause();
        if (!document.hidden) refreshCalendar(true);
    });
    setInterval(() => { if (!document.hidden) refreshCalendar(true); }, 60_000);
    refreshCalendar();
    openPicker();
}

// Small ink-and-gouache holiday illustrations on the same paper as the song picker.
function drawHolidayArtwork(canvas, id) {
    const g = canvas.getContext('2d');
    if (!g) return;
    const pine = '#426856', olive = '#82946c', wheat = '#d6a856', plum = '#845760';
    const orange = '#d77954', sand = '#f4d69d', ink = '#5b6151', paper = '#fffbef';
    const tones = {
        ROSH_HASHANAH: ['#ebd2af', '#bdc49a'], SUKKOT: ['#dce5c4', '#a5b297'],
        HANUKKAH: ['#e1e5d3', '#a4bbad'], TU_BISHVAT: ['#e0e8c6', '#a9bb8b'],
        PURIM: ['#f1d6cb', '#c1b4ac'], PASSOVER: ['#f1dcbd', '#bac3a2'],
        INDEPENDENCE_DAY: ['#d7e7e1', '#a7bfad'], SHAVUOT: ['#efe1bc', '#bcc39a'],
        NEW_YEAR: ['#dae3e7', '#b3c4bd'],
    };
    const [sky, distant] = tones[id];
    const path = (shape, fill, stroke, width = 1) => {
        const p = new Path2D(shape);
        if (fill) { g.fillStyle = fill; g.fill(p); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(p); }
    };
    const oval = (x, y, rx, ry, color, angle = 0) => {
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
        g.fill();
    };
    const sprig = (x, y, lean, size, color) => {
        g.save();
        g.translate(x, y); g.rotate(lean); g.scale(size, size);
        path('M0 0 Q-1 -13 2 -28', null, color, 1.4);
        for (let i = 0; i < 3; i++) {
            oval(-3 + i, -8 - i * 7, 2.2, 5, color, -.7);
            oval(4 + i, -11 - i * 6, 2.1, 4.5, color, .72);
        }
        g.restore();
    };
    g.save();
    g.setTransform(canvas.width / 420, 0, 0, canvas.height / 124, 0, 0);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = sky; g.fillRect(0, 0, 420, 124);
    oval(287, 30, 17, 17, '#f9e7b7');
    path('M0 56 Q39 32 80 51 T164 55 Q212 35 257 49 T343 48 Q390 32 420 40 V124 H0Z', distant);
    path('M0 60 Q57 55 98 69 T194 70 Q236 58 299 67 T420 56 V124 H0Z', '#d4dabb');
    path('M0 87 Q48 67 102 80 T203 80 Q254 65 298 78 T420 73 V124 H0Z', '#e8e3c8');
    path('M0 101 Q53 84 100 94 T215 98 Q259 83 316 94 T420 89 V124 H0Z', paper);
    for (let k = 0; k < 8; k++) {
        const x = 8 + k * 11;
        sprig(x, 105 + 2 * Math.sin(k * 3), (k - 4) * .12, .38 + .34 * Math.cos(k * 2) ** 2, '#a3ad90');
        sprig(421 - x, 104 + 4 * Math.sin(k * 4), (4 - k) * .11, .42 + .24 * Math.sin(k * 2) ** 2, '#a3ad90');
    }
    path('M92 31 q4 -2 7 2 q4 -4 8 -3 M107 21 q3 -1 5 2 q3 -4 6 -3', null, '#8d9c88', 1.4);
    g.save();
    g.translate(210, 98);
    oval(1, 0, 42, 3.4, '#adb49b');
    if (id === 'HANUKKAH') {
        path('M-14 -3 Q-7 -5 -4 -9 L-3 -31 H3 L4 -9 Q7 -5 14 -3 Z', '#9b814b', ink, 1.2);
        for (let k = 0; k < 4; k++) {
            const x = 10 + k * 8;
            const y = -35 - k * 4;
            for (const sign of [-1, 1]) {
                const side = x * sign;
                path('M0 ' + (-16 - k * 2) + ' Q' + side + ' ' + (-17 - k * 2) + ' ' + side + ' ' + y, null, '#806d49', 4.5);
                path('M0 ' + (-17 - k * 2) + ' Q' + (side - 1) + ' ' + (-18 - k * 2) + ' ' + (side - 1) + ' ' + y, null, '#d4af6b', 1.5);
            }
        }
        for (let k = -4; k <= 4; k++) {
            const x = k ? (2 + Math.abs(k) * 8) * Math.sign(k) : 0;
            const y = k ? -31 - Math.abs(k) * 4 : -49;
            const pigment = [pine, '#af725d', '#788c98'][Math.abs(k) % 3];
            path('M' + x + ' ' + (k ? y : -22) + ' V' + (y - 13), null, pigment, 3.8);
            g.save(); g.translate(x, y - 15);
            path('M0 0 C-6 -3 0 -7 1 -11 C1 -7 6 -4 0 0Z', orange);
            oval(0, -3.2, 1.1, 2.4, '#ffe6a1');
            g.restore();
        }
    } else if (id === 'ROSH_HASHANAH') {
        path('M-19 -44 C-41 -54 -49 -27 -38 -12 Q-27 2 -17 -5 Q-1 1 7 -17 C18 -38 3 -54 -14 -43Z', '#c56550', '#995740');
        path('M-16 -44 Q-17 -55 -10 -61', null, ink, 2.3);
        oval(-8, -52, 9, 3.5, olive, -.45);
        path('M-32 -35 Q-36 -30 -33 -24', null, '#e7a17e', 2.4);
        path('M8 -26 L46 -27 Q44 -5 28 -5 Q12 -5 8 -26Z', '#ca994f', '#806842', 1.4);
        oval(27, -27, 19, 3.6, '#edc578');
        path('M32 -30 L47 -53', null, '#89724d', 3); oval(46, -51, 4, 7, wheat, .55);
    } else if (id === 'SUKKOT') {
        path('M-36 -56 L24 -55 L42 -45 L39 -7 L-37 -5Z', sand, '#796d4c', 1.5);
        path('M-15 -50 L12 -50 L12 -6 L-15 -5Z', '#839471');
        path('M-38 -56 V-4 M23 -54 V-5 M41 -46 V-5', null, '#9a8056', 3);
        path('M-44 -54 Q-28 -59 -19 -65 Q12 -71 39 -54 L46 -47 Q21 -48 -1 -54 L-42 -50Z', pine);
        for (let k = 0; k < 11; k++) sprig(-31 + k * 6.8, -53 + .045 * k * k, .86, .45, k % 2 ? olive : '#a2a573');
        path('M-28 -50 Q-11 -36 16 -46', null, ink, 1.1);
        [-20,-9,4].forEach((x,k) => oval(x, -42 + Math.sin(k*2)*3, 2, 4, orange));
    } else if (id === 'TU_BISHVAT') {
        path('M-20 -3 Q-8 -4 -5 -10 L-3 -39 L5 -48 L2 -10 Q5 -4 18 -3Z', '#947656');
        path('M-2 -19 Q-12 -35 -24 -39 M0 -26 Q13 -40 24 -42', null, '#816e50', 2.2);
        for (const [x,y,l] of [[-15,-42,12],[-23,-50,11],[-5,-58,15],[9,-55,14],[22,-46,13],[2,-40,13]]) {
            oval(x,y,l,l*.88, x % 2 ? olive : pine, x/42);
        }
        sprig(-12,-42,-.7,.53,'#b9c08a'); sprig(12,-44,.54,.53,'#afbc81');
        oval(21,-4,5,2.5,'#9c9c88'); sprig(-32,-1,-.16,.38,olive);
    } else if (id === 'PURIM') {
        path('M24 -12 L36 0', null, '#95714e', 3.5);
        path('M-43 -47 Q-26 -38 -13 -46 Q0 -53 12 -45 Q25 -37 42 -51 L37 -26 Q29 -7 10 -21 Q0 -33 -8 -24 Q-31 -4 -40 -29Z', '#b47279', plum, 1.8);
        path('M-34 -37 Q-23 -42 -13 -35 Q-24 -24 -34 -37Z M12 -34 Q22 -43 33 -38 Q25 -26 12 -34Z', '#f6dfb3');
        path('M-39 -44 Q-23 -35 -14 -41 Q1 -48 12 -41 Q26 -34 39 -45', null, '#e8b985', 1.5);
        g.save(); g.translate(32,-45); g.rotate(.52);
        path('M0 0 Q-13 -25 1 -40 Q12 -18 0 0Z', olive, pine);
        path('M0 -2 L2 -32', null, '#c7cc93', 1.4);
        g.restore();
    } else if (id === 'PASSOVER') {
        oval(0,-8,45,6,'#879d98'); oval(0,-10,42,4,'#cee0cf');
        g.save(); g.rotate(-.36);
        path('M-28 -50 Q-4 -54 27 -48 L24 -12 Q-1 -8 -29 -14Z', '#d7af75', '#9a7d56', 1.3);
        g.restore();
        path('M-25 -45 Q0 -48 29 -41 L28 -12 Q0 -9 -28 -13Z', '#eccb91', '#9b825b', 1.6);
        for (let j=0; j<5; j++) for (let k=0; k<9; k++) oval(-21+k*5.4, -39+j*5+.8*Math.sin(k+j), 1.2,.7,'#af8b5e');
        sprig(33,-8,.59,.65,olive);
    } else if (id === 'INDEPENDENCE_DAY') {
        path('M-27 -2 L-29 -66', null, ink, 2.8);
        path('M-29 -63 C-2 -75 11 -48 39 -60 L37 -24 C12 -12 2 -39 -27 -26Z', '#fff8df', '#929889', 1);
        path('M-28 -56 C-4 -66 12 -41 38 -53 M-27 -33 C-2 -44 12 -18 37 -30', null, '#648694', 3);
        path('M6 -51 L-1 -39 L13 -39 Z M-1 -47 L13 -47 L6 -35 Z', null, '#648694', 1.2);
        sprig(-31,-1,-.66,.74,olive); sprig(-23,0,.8,.56,pine);
    } else if (id === 'SHAVUOT') {
        for (let k = -3; k <= 3; k++) {
            g.save(); g.translate(k * 1.8,-8); g.rotate(k*.198);
            path('M0 0 Q2 -26 0 -58',null,'#a3844a',1.4);
            for(let j=0;j<5;j++) {
                oval(-2,-32-j*4,2.5,4.8,k%2 ? wheat : '#c59c59',-.64);
                oval(2,-34-j*4,2.5,4.8,k%2 ? sand : wheat,.64);
            }
            g.restore();
        }
        path('M-17 -20 Q0 -17 16 -20 L21 -5 Q0 2 -20 -6Z', '#b78c64', '#8b7355', 1.3);
        for(let k=-2;k<=2;k++) path('M'+k*5+' -17 l2 12',null,'#d9b680',1.3);
    } else {
        oval(0,-35,28,27,'#b9956b'); oval(-1,-36,24.2,23.6,'#fff0cd'); oval(-1,-36,2.2,2.2,pine);
        for(let k=0;k<12;k++) {
            const angle=k*Math.PI/6;
            oval(-1+19*Math.sin(angle),-36+19*Math.cos(angle),1,1.5,ink,-angle);
        }
        path('M-1 -36 L-8 -47 M-1 -36 L-2 -52',null,pine,2);
        path('M-17 -14 L-20 -5 M16 -14 L19 -5',null,ink,3);
        sprig(26,-3,.9,.8,olive); sprig(-29,-5,-.85,.66,pine);
    }
    g.restore();
    let seed = 683;
    function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (let k = 0; k < 1900; k++) {
        g.fillStyle = k % 3 ? 'rgba(255,255,244,.19)' : 'rgba(89,85,54,.08)';
        g.fillRect(rand()*420, rand()*122, .5 + rand() * .8, .4 + rand() * .5);
    }
    g.restore();
}

