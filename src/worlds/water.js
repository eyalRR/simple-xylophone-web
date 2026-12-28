import {EYE, FOCAL, framing, groundAt, imageSpan, sunAcross} from './framing.js';
import {link, upload} from './gl.js';
import {H, nearShore, waterlines} from './artwork.js';
import {createWorker} from './painter.js';
import {createTide, runup, waveCount} from './surf.js';
import {fragment, vertex} from './water-shader.js';

// Living water for every landscape. It covers the prepared picture with the same painting,
// and gives way to that picture when WebGL 2 is missing or runs in software.
const LIFETIME = 9;
const DISSOLVE = 1.25;

const linear = (hex, k = 1) => [1, 3, 5].map(i => k * (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const mood = (deep, shallow, thread, road, mist, night = 0) => ({
    deep: linear(deep), shallow: linear(shallow), thread: linear(thread), road: linear(road),
    mist: linear(mist), glow: linear(road, night ? .75 : .6), night: [night],
});
const moods = {
    bamboo: mood('#3f8f8c', '#86c6b6', '#d8efdf', '#ffeec4', '#b9d8c8'),
    sunset: mood('#75899d', '#c9a795', '#e8d3c4', '#ffe3ae', '#e2b8a4'),
    alpine: mood('#2f4a6c', '#6c8aac', '#9fb8d0', '#fbf0d0', '#8c9bb6', 1),
    sakura: mood('#7fa9a4', '#bdd6ca', '#f3ede2', '#ffe9c8', '#cfd6c8'),
};

// `heard` returns where the surf recording is, or null while it does not play.
export function createWater(stage, {tall: isTall, changed, heard = () => null}) {
    const canvas = document.createElement('canvas');
    canvas.className = 'living-water';
    const gl = canvas.getContext('webgl2', {
        alpha: false, antialias: false, depth: false, failIfMajorPerformanceCaveat: true,
    });
    function start() {
        const at = link(gl, vertex, fragment);
        if (at) {
            ['lakeA', 'bankA', 'lakeB', 'bankB'].forEach((name, i) => gl.uniform1i(at[name], i));
            gl.uniform2fv(at.beach, nearShore.flat());
        }
        return at;
    }
    let at = gl && start();
    if (!at) return null;

    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    let current, incoming, blend = 0, gaze = 0, time = 20, scale = 1, slow = 0;
    let view = {zoom: 1, x: 0, y: 0}, frame, last = 0, skipped = false;
    let strikes = [];
    let raft = null, much = [1, 0];
    const waves = new Float32Array(96);
    // The next waves on their way to the beach, one second apart, and the latest few on the sand.
    const tide = createTide(), swells = new Float32Array(32), sand = new Float32Array(6);
    let wet = 0;
    const painter = createWorker();
    if (!painter) return null;

    // The worker paints with the code that made the pictures, so this also works from disk.
    const jobs = new Map();
    painter.onmessage = ({data}) => {
        jobs.get(data.id)?.(data);
        jobs.delete(data.id);
    };
    painter.onerror = () => {
        for (const done of jobs.values()) done(null);
        jobs.clear();
        retire();
    };
    let serial = 0;
    function paint(key, tall) {
        const id = ++serial;
        return new Promise(done => {
            jobs.set(id, done);
            painter.postMessage({id, water: key, width: tall ? 640 : 1680, height: tall ? 1160 : 984});
        });
    }

    function texture(image) {
        const map = upload(gl, image);
        image.close();
        return map;
    }
    function release(world) {
        if (world) for (const map of [world.lake, world.bank]) gl.deleteTexture(map);
    }

    let request = 0;
    async function prepare(key) {
        const mine = ++request, tall = isTall();
        const images = await paint(key, tall);
        if (!images) return null;
        if (mine !== request || gl.isContextLost()) {
            images.lake.close();
            images.bank.close();
            return null;
        }
        return {key, tall, land: images.land, lake: texture(images.lake), bank: texture(images.bank)};
    }
    // Returns once the landscape is ready, so the picture and the wildlife can change with it.
    async function show(key) {
        const world = await prepare(key);
        if (!world) return;
        if (incoming) {
            release(current);
            current = incoming;
        }
        if (!current || current.tall !== world.tall || quiet.matches) {
            release(current);
            current = world;
            incoming = null;
        } else {
            incoming = world;
            blend = 0;
        }
        retired = false;
        canvas.classList.add('ready');
        changed();
        wake();
    }

    function geometry(world) {
        return framing({width: stage.clientWidth, height: stage.clientHeight, tall: world.tall,
            waterline: waterlines[world.key], gaze});
    }
    function between(name) {
        const from = moods[current.key][name];
        return incoming ? from.map((v, i) => v + (moods[incoming.key][name][i] - v) * mixing()) : from;
    }
    const mixing = () => incoming ? blend * blend * (3 - 2 * blend) : 0;
    // How much of one landscape is on the screen while two of them dissolve.
    const share = key => !current ? 0 : (current.key === key ? 1 - mixing() : 0) + (incoming?.key === key ? mixing() : 0);
    // The current placement of the painting. It moves smoothly even between two landscapes.
    function place() {
        if (!current) return null;
        const from = geometry(current);
        if (!incoming) return from;
        const to = geometry(incoming), k = mixing();
        return Object.fromEntries(Object.keys(from).map(name => [name, from[name] + (to[name] - from[name]) * k]));
    }

    // Near the painting the camera sees brushwork, so the water steps aside for it.
    const presence = () => Math.max(0, Math.min(1, (2.4 - view.zoom) / 1.2));

    function draw() {
        const shown = presence();
        canvas.style.opacity = current ? String(shown) : '';
        if (!current || !shown || gl.isContextLost()) return;
        const width = stage.clientWidth, height = stage.clientHeight;
        const ratio = Math.min(devicePixelRatio || 1, 2) * scale;
        const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
        if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, {width: w, height: h});
        const f = place(), next = incoming ?? current, k = mixing(), aspect = width / height;
        gl.viewport(0, 0, w, h);
        [current.lake, current.bank, next.lake, next.bank].forEach((map, i) => {
            gl.activeTexture(gl.TEXTURE0 + i);
            gl.bindTexture(gl.TEXTURE_2D, map);
        });
        for (const name of ['deep', 'shallow', 'thread', 'road', 'mist', 'glow']) gl.uniform3fv(at[name], between(name));
        gl.uniform1f(at.night, between('night')[0]);
        gl.uniform1f(at.blend, k);
        gl.uniform1f(at.lineA, waterlines[current.key] / H);
        gl.uniform1f(at.lineB, waterlines[next.key] / H);
        const sun = sunAcross(current.key, current.tall) * (1 - k) + sunAcross(next.key, next.tall) * k;
        gl.uniform1f(at.sunX, (sun - .5) / f.across / FOCAL);
        gl.uniform2f(at.size, w, h);
        gl.uniform2f(at.span, f.across, f.down);
        gl.uniform3fv(at.eye, EYE);
        gl.uniform1f(at.focal, FOCAL);
        gl.uniform1f(at.horizon, f.horizon);
        gl.uniform1f(at.pitch, -Math.atan(f.horizon / FOCAL));
        gl.uniform1f(at.banks, bankOpacity(f));
        gl.uniform3f(at.look, view.zoom, aspect * ((.5 - view.x) / view.zoom - .5),
            .5 - (.5 - view.y) / view.zoom);
        gl.uniform1f(at.time, time);
        waves.fill(0);
        for (let i = 0; i < 24; i++) waves.set(strikes[i] ?? [0, 0, 1e6, 1], i * 4);
        gl.uniform4fv(at.strikes, waves);
        const sea = share('sunset') * tide.strength(), now = tide.time();
        gl.uniform1f(at.sea, sea);
        if (sea) {
            const from = Math.floor(waveCount(now));
            for (let i = 0; i < 16; i++) swells.set([waveCount(now + i) - from, runup(now + i)], i * 2);
            for (let i = 0; i < 6; i++) sand[i] = runup(now - .25 + i * .1);
            gl.uniform2fv(at.swells, swells);
            gl.uniform1fv(at.sand, sand);
            gl.uniform1f(at.wet, wet);
            gl.uniform1f(at.across, imageSpan(current.tall));
            const beach = groundAt(width / 2, f.y + nearShore[5][1] * f.scale, {width, height, horizon: f.horizon});
            gl.uniform1f(at.shoreline, beach?.z ?? 0);
        }
        gl.uniform2f(at.much, ...much);
        gl.uniform1i(at.afloat, raft ? 25 : 0);
        if (raft) {
            gl.uniform4fv(at.raft, raft.places);
            gl.uniform3fv(at.raftSize, raft.sizes);
            gl.uniform4fv(at.raftTop, raft.tops);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const bankOpacity = f => Math.max(0, Math.min(1, f.lift * 2 - .6));

    function tick(now) {
        frame = requestAnimationFrame(tick);
        const gap = now - last;
        last = now;
        const dt = Math.min(.05, gap / 1000);
        time += dt;
        // The recording does not wait for slow frames, so the sea counts all of the time that passed.
        const passed = gap / 1000;
        tide.advance(passed, heard());
        wet = Math.max(runup(tide.time()), wet - passed * .09);
        strikes = strikes.filter(strike => time - strike[2] < LIFETIME);
        if (incoming) {
            blend += Math.min(.25, gap / 1000) / DISSOLVE;
            if (blend >= 1) {
                release(current);
                [current, incoming, blend] = [incoming, null, 0];
            }
            changed();
        }
        // Drop resolution before frames. Still water needs only every other frame.
        slow = gap > 34 && gap < 400 ? slow + 1 : Math.max(0, slow - .5);
        if (slow > 24 && scale > .4) {
            slow = 0;
            scale *= .8;
        }
        const lively = incoming || strikes.some(strike => time - strike[2] < 5) || now - moved < 200;
        skipped = !lively && !skipped;
        if (!skipped) draw();
    }
    let moved = 0;
    function wake() {
        cancelAnimationFrame(frame);
        last = performance.now();
        if (!current || document.hidden) return;
        if (quiet.matches) {
            strikes = [];
            draw();
        } else frame = requestAnimationFrame(tick);
    }
    function refresh() {
        moved = performance.now();
        if (quiet.matches) draw();
    }

    let retired = false;
    function retire() {
        retired = true;
        cancelAnimationFrame(frame);
        current = incoming = null;
        canvas.classList.remove('ready');
        changed();
    }
    canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        const key = (incoming ?? current)?.key;
        retire();
        canvas.addEventListener('webglcontextrestored', () => {
            at = start();
            if (at && key) void show(key);
        }, {once: true});
    });
    document.addEventListener('visibilitychange', wake);
    quiet.addEventListener('change', wake);
    new ResizeObserver(() => {
        const world = incoming ?? current;
        if (world && world.tall !== isTall()) void show(world.key);
        // Resizing clears the canvas, so it is filled again before the browser paints.
        draw();
    }).observe(stage);

    return {
        canvas, show, place, share,
        // Where the sea is in its recording, so that the sound can join it.
        tide: tide.time,
        ready: () => Boolean(current),
        // The horizon for anything that shares the water's space, also before the first paint.
        horizon: key => retired ? null : (place() ?? geometry({key, tall: isTall()})).horizon,
        line: () => (retired || !current || !stage.clientHeight) ? null : place().line / stage.clientHeight,
        // Bars that float on the water: {places, sizes} as in the shader, or null, and the size of the
        // waves under them. Bars that only float move no faster than the water itself.
        carry(next, moving = true, waves = [1, 0]) {
            raft = next;
            much = next ? waves : [1, 0];
            if (moving || quiet.matches) refresh();
        },
        // The clock of the swell, for what floats on it.
        clock: () => time,
        rings: () => strikes,
        presence: () => current ? presence() : 0,
        banks: () => current ? bankOpacity(place()) : 1,
        lookUp(next) { gaze = next; refresh(); },
        follow(next) { view = next; refresh(); },
        // A strike at a place on the screen. Returns false on land and in the sky.
        strike(x, y, pitch) {
            if (!current) return false;
            const width = stage.clientWidth, height = stage.clientHeight, f = place();
            const point = groundAt(x, y, {width, height, horizon: f.horizon});
            if (!point || point.z < -34) return false;
            const world = incoming ?? current;
            if (bankOpacity(f) > .5) {
                const across = Math.floor(96 * (.5 + (x - width / 2) / height * f.across));
                const down = Math.floor(96 * (waterlines[world.key] / H + (y - f.line) / height * f.down));
                if (world.land[96 * Math.min(95, Math.max(0, down)) + Math.min(95, Math.max(0, across))] > 128) return false;
            }
            if (quiet.matches) return true;
            strikes.push([point.x, point.z, time, pitch]);
            if (strikes.length > 16) strikes.shift();
            return true;
        },
    };
}
