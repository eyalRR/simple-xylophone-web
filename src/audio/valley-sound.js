import {position} from '../worlds/director.js';

export const excerpts = {stream:720000, birds:920000, wind:300000};
const fields = {
    stream: {level:.245, radius:.128, points:['shoal','lilies','shallows']},
    birds: {level:.19, radius:.26, points:['landing','swifts','bank']},
    wind: {level:.123, radius:.18, points:['bank','meadow']},
};

export function valleyMix({zoom, x, y}, aspect) {
    const focus = 1 - 1/zoom;
    const mix = {bed: 1 - .59*focus};
    for (const [name, field] of Object.entries(fields)) {
        let weight = 0, balance = 0, proximity = 0;
        for (const point of field.points) {
            const p = position(point, aspect);
            const dx = p.x - (.5-x)/zoom;
            const dy = p.y - (.5-y)/zoom;
            const distance = Math.hypot(dx*aspect, dy) / field.radius;
            const strength = 1 / (1 + distance*distance);
            proximity = Math.max(proximity, strength);
            weight += strength*strength;
            balance += strength*strength * Math.tanh(zoom*dx*2);
        }
        mix[name] = {
            gain: focus * field.level * (.09 + .91*proximity),
            pan: .72 * balance/weight,
            cutoff: 1550 + 10300 * proximity * focus,
        };
    }
    return mix;
}

function packagedAudio() {
    // Local files cannot route a neighbouring MP3 through MediaElementSource.
    return new Promise((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = './assets/audio/valley.js';
        tag.onload = () => { tag.remove(); resolve(tag.tracks); };
        tag.onerror = () => { tag.remove(); reject(new Error('Missing valley audio')); };
        document.head.append(tag);
    });
}

let buffers;
async function load(ctx) {
    const packed = location.protocol === 'file:' ? await packagedAudio() : null;
    return Promise.all(Object.entries(excerpts).map(async ([name, limit]) => {
        const response = packed ? await fetch('data:audio/mpeg;base64,' + packed[name])
            : await fetch('./assets/audio/' + name + '.mp3', {headers:{Range:'bytes=0-' + (limit-1)}});
        if (!response.ok) throw new Error('Missing ' + name);
        const buffer = await ctx.decodeAudioData((await response.arrayBuffer()).slice(0,limit));
        // Blend the end into the first second and resume after that overlap.
        const overlap = buffer.sampleRate;
        for (let ch=0; ch<buffer.numberOfChannels; ch++) {
            const samples = buffer.getChannelData(ch);
            for (let i=0; i<overlap; i++) {
                const end = samples.length-overlap+i;
                const angle = Math.PI*.5*i/overlap;
                samples[end] = samples[end]*Math.cos(angle) + samples[i]*Math.sin(angle);
            }
        }
        return {name, buffer};
    }));
}

export function createSoundscape(ctx, destination, setBed) {
    let latest, loading = false, stopped = false, pending;
    const voices = [];
    function apply() {
        pending = 0;
        const now = ctx.currentTime;
        setBed(latest.bed);
        for (const {name, pan, filter, level} of voices) {
            const target = latest[name];
            pan.pan.setTargetAtTime(target.pan, now, .38);
            filter.frequency.setTargetAtTime(target.cutoff, now, .62);
            level.gain.setTargetAtTime(target.gain, now, .65);
        }
    }
    async function start() {
        loading = true;
        buffers ??= load(ctx).catch(error => { buffers = null; throw error; });
        const tracks = await buffers;
        if (stopped) return;
        for (const {name, buffer} of tracks) {
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.loop = true;
            source.loopStart = 1;
            const level = ctx.createGain();
            level.gain.value = 0;
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.Q.value = 0;
            const pan = ctx.createStereoPanner();
            source.connect(filter).connect(pan).connect(level).connect(destination);
            voices.push({name, source, level, filter, pan});
            source.start(0, buffer.duration * .32);
        }
        apply();
    }
    return {
        move(view, aspect) {
            if (stopped || !aspect || (!loading && view.zoom === 1)) return;
            latest = valleyMix(view, aspect);
            if (!loading) start().catch(() => { /* Keep the original stream if decoding fails. */ });
            else if (voices.length && !pending) pending = setTimeout(apply, 50);
        },
        stop(fall) {
            stopped = true;
            clearTimeout(pending);
            const now = ctx.currentTime;
            for (const {source, level} of voices) {
                level.gain.setTargetAtTime(0, now, fall ? fall/4 : .06);
                source.stop(now + (fall || .35));
                source.onended = () => level.disconnect();
            }
        },
    };
}
