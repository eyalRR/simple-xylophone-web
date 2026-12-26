import {present} from '../worlds/director.js';

// Relative level and minimum pause between gestures at the same place.
const sounds = {
    herons: {clips: ['wings'], level: .095, pause: 2.2},
    swifts: {clips: ['calls'], level: .066, pause: 6},
    meadow: {clips: ['mouse', 'squeak', 'mouse'], level: .071, pause: 3.5},
    shoal: {clips: ['water'], level: .09, pause: 3.4},
    shallows: {clips: ['water'], level: .065, pause: 5, rate: 1.26},
    lilies: {clips: ['reeds', 'water'], level: .046, pause: 4},
    bank: {clips: ['reeds', 'water'], level: .063, pause: 5},
    landing: {clips: ['wood', 'water'], level: .073, pause: 4},
    boat: {clips: ['wood', 'water'], level: .085, pause: 3, rate: .86},
    lighthouse: {clips: ['water'], level: .085, pause: 2, rate: .59},
    cabin: {clips: ['fire'], level: .09, pause: 1.4},
    bridge: {clips: ['water', 'wood'], level: .075, pause: 4, rate: .8},
    butterflies: {clips: ['reeds'], level: .036, pause: 5, rate: 1.32},
};

// Use the close-up's actual framing during a dissolve. Its mix fades independently.
export function pointMix(listener, aspect, point) {
    const {x, y, zoom} = listener.shot ?? listener;
    const depth = point.depth ?? 1;
    const dx = (x + zoom * point.x - .5) * depth;
    const dy = (y + zoom * point.y - .5) * depth;
    const distance = Math.hypot(dx * aspect, dy);
    const focus = 1 - 1 / zoom;
    const proximity = focus / (1 + (distance / .42) ** 2);
    return {
        gain: proximity * (listener.amount ?? 1) * (point.presence ?? 1),
        pan: .9 * Math.tanh(2.1 * dx),
        cutoff: 1300 + 11700 * proximity,
    };
}

let library;
function loadClips(ctx) {
    // A classic script also works when the packaged studio opens directly from disk.
    library ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './assets/audio/close-ups.js';
        script.onload = () => {
            script.remove();
            const clips = new Map();
            resolve(name => {
                if (!clips.has(name)) {
                    const bytes = Uint8Array.from(atob(script.clips[name]), char => char.charCodeAt(0));
                    clips.set(name, ctx.decodeAudioData(bytes.buffer));
                }
                return clips.get(name);
            });
        };
        script.onerror = () => {
            script.remove();
            library = null;
            reject(new Error('Missing close-up sounds'));
        };
        document.head.append(script);
    });
    return library;
}

export function createCloseUps(ctx, destination, world) {
    const voices = new Map();
    const cues = new Map();
    let timer, listener, aspect, locate, clip, stopped = false;

    function mix(name) {
        if (!cues.has(name) || (listener.subject && listener.subject !== name)) return;
        const point = locate(name, aspect, world, (listener.shot ?? listener).zoom);
        if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
            return pointMix(listener, aspect, point);
        }
    }

    function aim(voice, target) {
        const now = ctx.currentTime;
        voice.level.gain.setTargetAtTime((target?.gain ?? 0) * voice.volume, now, .115);
        if (target) {
            voice.pan.pan.setTargetAtTime(target.pan, now, .085);
            voice.filter.frequency.setTargetAtTime(target.cutoff, now, .16);
        }
    }

    async function play(name, cue) {
        const sound = sounds[name];
        const key = sound.clips[cue.index % sound.clips.length];
        cue.next = Infinity;
        try {
            const buffer = await clip(key);
            if (stopped || !timer || document.hidden || voices.size >= 2 || cue !== cues.get(name)) return;
            const target = mix(name);
            if (voices.has(name) || !target || target.gain < .16) return;
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.playbackRate.value = (sound.rate ?? 1) * (.95 + Math.random() * .1);
            const level = ctx.createGain();
            level.gain.value = 0;
            const filter = ctx.createBiquadFilter();
            filter.Q.value = 0;
            filter.frequency.value = target.cutoff;
            const pan = ctx.createStereoPanner();
            pan.pan.value = target.pan;
            source.connect(filter).connect(pan).connect(level).connect(destination);
            const voice = {source, filter, pan, level, volume: sound.level};
            voices.set(name, voice);
            aim(voice, target);
            source.onended = () => {
                level.disconnect();
                voices.delete(name);
                cue.next = ctx.currentTime + sound.pause * (1 + Math.random() * .7);
            };
            source.start();
            cue.index++;
        } catch {
            // A failed clip leaves the landscape's field recording playing.
            cue.next = ctx.currentTime + 30;
        } finally {
            if (!voices.has(name) && cue.next === Infinity) cue.next = 0;
        }
    }

    function update() {
        const quiet = document.hidden || ctx.state !== 'running';
        for (const [name, voice] of voices) aim(voice, quiet ? null : mix(name));
        if (quiet || !clip || voices.size >= 2) return;
        let nearest, strength = .16;
        for (const name of cues.keys()) {
            const target = mix(name);
            if (target && target.gain > strength) {
                strength = target.gain;
                nearest = name;
            }
        }
        const cue = cues.get(nearest);
        if (cue && !voices.has(nearest) && ctx.currentTime >= cue.next) void play(nearest, cue);
    }

    function rest(fall) {
        clearInterval(timer);
        timer = null;
        for (const {source, level} of voices.values()) {
            level.gain.setTargetAtTime(0, ctx.currentTime, fall / 5);
            source.stop(ctx.currentTime + fall);
        }
    }

    return {
        move(view, ratio, position) {
            if (stopped || !ratio || !position || !ctx.createStereoPanner) return;
            if (view.zoom <= 1 || view.amount === 0) {
                if (timer) rest(.45);
                return;
            }
            if (!aspect || (aspect <= 2/3) !== (ratio <= 2/3)) {
                cues.clear();
                const names = present(world, ratio);
                if (world !== 'sakura') names.push('herons');
                for (const name of names) cues.set(name, {next: 0, index: 0});
            }
            listener = view;
            aspect = ratio;
            locate = position;
            if (timer) return;
            // A resting lens still hears travellers crossing the frame.
            timer = setInterval(update, 80);
            loadClips(ctx).then(read => { clip = read; }).catch(() => {});
        },
        stop(fall) {
            stopped = true;
            rest(fall || .32);
        },
    };
}
