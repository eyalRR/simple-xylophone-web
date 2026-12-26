import {MALLET_SAMPLES} from './mallet-samples.js';
import {startNatureAudio} from './nature-audio.js';

import {DROPS, WASH} from './water-samples.js';

// Both the mallets and the water recordings use the same offline PCM format.
function decodeSample(ctx, pcm) {
    const bytes = atob(pcm);
    const buffer = ctx.createBuffer(1, bytes.length / 2, 24000);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
        const value = bytes.charCodeAt(i * 2) | bytes.charCodeAt(i * 2 + 1) << 8;
        data[i] = (value << 16 >> 16) / 32768;
    }
    return buffer;
}

// Playback speed, droplet level and wash level for each shoreline.
const shores = {
    bamboo: {rate: 1, drop: .078, wash: .043},
    sunset: {rate: .76, drop: .048, wash: .085},
    alpine: {rate: 1.15, drop: .083, wash: .031},
    sakura: {rate: .91, drop: .058, wash: .038},
};

export class SoundEngine {
    constructor() {
        this.instrument = 'xylophone';
        this.ctx = null;
        this.compressor = null;
        this.dryBus = null;
        this.roomSend = null;
        this.samples = new Map();
        this.nature = null;
    }

    #ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            this.ctx = new AudioCtx();

            // Master DynamicsCompressorNode so chords & glissandos never clip
            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
            this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
            this.compressor.ratio.setValueAtTime(5, this.ctx.currentTime);
            this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
            this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);
            this.compressor.connect(this.ctx.destination);

            // Dry bus
            this.dryBus = this.ctx.createGain();
            this.dryBus.gain.setValueAtTime(0.88, this.ctx.currentTime);
            this.dryBus.connect(this.compressor);

            // Soft room: a short, smooth stereo tail instead of discrete echoes.
            this.roomSend = this.#createRoom(this.ctx);
        }

        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    #warming = false;

    #samplesFor(instrument) {
        let choices = this.samples.get(instrument);
        if (choices) return choices;
        const targetKind = instrument === 'metallophone' ? 'metal' : 'wood';
        choices = [];
        for (const [kind, root, pcm] of MALLET_SAMPLES) {
            if (kind !== targetKind) continue;
            const buffer = decodeSample(this.ctx, pcm);
            choices.push({instrument, root, buffer});
        }
        this.samples.set(instrument, choices);
        return choices;
    }

    // Decode the other instrument while the page is idle, so its first strike does not wait.
    #warmUp(instrument) {
        if (this.#warming || !this.ctx || this.samples.has(instrument)) return;
        this.#warming = true;
        const idle = window.requestIdleCallback ?? (callback => setTimeout(callback, 200));
        idle(() => {
            this.#warming = false;
            this.#samplesFor(instrument);
        });
    }

    get currentTime() {
        return this.ctx?.currentTime ?? 0;
    }

    async resume() {
        const ctx = this.#ensureContext();
        if (!ctx) throw new Error('Audio unavailable');
        if (ctx.state !== 'running') await ctx.resume();
    }

    playNote(freq, pan = 0, scheduled = null) {
        const ctx = this.#ensureContext();
        if (!ctx) return;

        const now = scheduled?.time ?? ctx.currentTime;
        const strength = scheduled?.velocity ?? 1;
        const voiceGain = ctx.createGain();

        // Safe stereo panner with GainNode fallback
        let outNode = voiceGain;
        if (typeof ctx.createStereoPanner === 'function') {
            const panner = ctx.createStereoPanner();
            panner.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, pan)), now);
            voiceGain.connect(panner);
            outNode = panner;
        }
        if (scheduled) {
            outNode.connect(scheduled.output);
        } else {
            outNode.connect(this.dryBus);
            outNode.connect(this.roomSend);
        }

        const instrument = scheduled?.instrument ?? this.instrument;
        const choices = this.#samplesFor(instrument);
        this.#warmUp(instrument === 'metallophone' ? 'xylophone' : 'metallophone');
        const sample = choices.reduce((best, item) =>
            Math.abs(Math.log2(item.root/freq)) < Math.abs(Math.log2(best.root/freq)) ? item : best);
        const source = ctx.createBufferSource();
        source.buffer = sample.buffer;
        const rate = freq / sample.root;
        source.playbackRate.value = rate;
        const naturalLength = source.buffer.duration / rate;
        const length = Math.min(naturalLength, scheduled?.duration ?? naturalLength, instrument === 'metallophone' ? 3 : 1.3);
        voiceGain.gain.setValueAtTime(strength * .62, now);
        voiceGain.gain.setValueAtTime(strength * .62, now + Math.max(0,length-.055));
        voiceGain.gain.linearRampToValueAtTime(0,now+length);
        source.connect(voiceGain);
        source.start(now);
        source.stop(now+length);
    }

    #createRoom(ctx) {
        // Decaying noise, generated here so the offline package needs no impulse file.
        // Each side gets its own noise so the tail spreads in stereo.
        const length = Math.floor(ctx.sampleRate * 1.1);
        const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
        let seed = 7;
        for (let channel = 0; channel < 2; channel++) {
            const data = impulse.getChannelData(channel);
            for (let i = 0; i < length; i++) {
                seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
                const time = i / ctx.sampleRate;
                data[i] = (seed / 2147483648 - 1) * Math.exp(-time * 5.5) * Math.min(1, time / .012);
            }
        }
        const send = ctx.createGain();
        const room = ctx.createConvolver();
        room.buffer = impulse;
        const tone = ctx.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 4200;
        const level = ctx.createGain();
        level.gain.value = .16;
        send.connect(room).connect(tone).connect(level).connect(this.compressor);
        return send;
    }

    #createOutputBus() {
        const output = this.ctx.createGain();
        output.connect(this.dryBus);
        output.connect(this.roomSend);
        return output;
    }

    createReplayOutput() {
        const output = this.#createOutputBus();
        return {
            playNote: (freq, pan, time) => this.playNote(freq, pan, {time, output}),
            disconnect: () => output.disconnect(),
        };
    }

    createScoreOutput() {
        const output = this.#createOutputBus();
        const voices = new Map();
        for (const instrument of ['xylophone', 'metallophone']) {
            const lane = this.ctx.createGain();
            lane.gain.value = Number(instrument === this.instrument);
            lane.connect(output);
            voices.set(instrument, lane);
        }
        this.scoreVoices = voices;
        return {
            playNote: (freq, pan, timing) => {
                for (const [instrument, lane] of voices) {
                    this.playNote(freq, pan, {...timing, instrument, output: lane});
                }
            },
            disconnect: () => {
                output.disconnect();
                if (this.scoreVoices === voices) this.scoreVoices = null;
            },
        };
    }

    #foldVoice(freq, {instrument, gain, cutoff, length, pan = 0, wet = true}) {
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const choices = this.#samplesFor(instrument);
        const sample = choices.reduce((best, item) =>
            Math.abs(Math.log2(item.root/freq)) < Math.abs(Math.log2(best.root/freq)) ? item : best);
        const source = ctx.createBufferSource();
        source.buffer = sample.buffer;
        source.playbackRate.value = freq / sample.root;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = cutoff;
        const voice = ctx.createGain();
        voice.gain.setValueAtTime(gain, now);
        voice.gain.setValueAtTime(gain, now + length * .6);
        voice.gain.linearRampToValueAtTime(0, now + length);
        source.connect(filter).connect(voice);
        let out = voice;
        if (typeof ctx.createStereoPanner === 'function') {
            out = ctx.createStereoPanner();
            out.pan.value = Math.max(-.8, Math.min(.8, pan));
            voice.connect(out);
        }
        out.connect(this.dryBus);
        if (wet) out.connect(this.roomSend);
        source.start(now);
        source.stop(now + length);
    }

    // Fold sounds reuse the live context and never wake suspended audio.
    foldChime(freq, pan) {
        if (this.ctx?.state !== 'running') return;
        this.#foldVoice(freq, {instrument: this.instrument, gain: .16 * .62, cutoff: 3000, length: .9, pan});
    }

    #nextDrop = 0;
    #lastTouch = -Infinity;
    #lastCrossing = -Infinity;
    #waterSamples = new Map();

    #waterSound(pcm, rate, gain, pan) {
        const ctx = this.ctx;
        if (!this.#waterSamples.has(pcm)) this.#waterSamples.set(pcm, decodeSample(ctx, pcm));
        const source = ctx.createBufferSource();
        source.buffer = this.#waterSamples.get(pcm);
        source.playbackRate.value = rate;
        const level = ctx.createGain();
        level.gain.value = gain;
        source.connect(level);
        if (ctx.createStereoPanner) {
            const panner = ctx.createStereoPanner();
            panner.pan.value = Math.max(-.8, Math.min(.8, pan));
            level.connect(panner).connect(this.dryBus);
        } else level.connect(this.dryBus);
        source.start();
    }

    splash(pan, depth) {
        if (!this.nature || this.ctx?.state !== 'running') return;
        const gap = this.currentTime - this.#lastTouch;
        if (gap < .065) return;
        this.#lastTouch = this.currentTime;
        const shore = shores[this.nature.world];
        const near = Math.max(0, Math.min(1, (depth - .3) / .7));
        const rate = shore.rate * (1.14 - .29 * near);
        const strength = (.62 + .38 * near) * Math.min(1, .45 + gap);
        this.#waterSound(DROPS[this.#nextDrop], rate, shore.drop * strength, pan);
        this.#nextDrop = (this.#nextDrop + 1) % DROPS.length;
        if (gap > .55) this.#waterSound(WASH, rate, shore.wash * strength, pan);
    }

    // The centre bars break the surface first. Their neighbours share the same wash.
    crossWater(sinking) {
        if (!this.nature || this.ctx?.state !== 'running' || document.hidden) return;
        if (this.currentTime - this.#lastCrossing < .65) return;
        this.#lastCrossing = this.currentTime;
        const shore = shores[this.nature.world];
        this.#waterSound(WASH, shore.rate * (sinking ? .84 : 1.06), shore.wash * 2, 0);
    }

    // A soft, muffled note for a finger on the water in calm mode.
    waterTouch(freq, pan) {
        if (this.ctx?.state !== 'running') return;
        this.#foldVoice(freq, {instrument: 'xylophone', gain: .13, cutoff: 1500, length: 1.6, pan});
    }

    foldKnock() {
        const ctx = this.ctx;
        if (ctx?.state !== 'running') return;
        this.#foldVoice(118, {instrument: 'xylophone', gain: .6 * .62, cutoff: 650, length: .32, wet: false});
        // A low, soft body thump under the wood.
        const now = ctx.currentTime;
        const thump = ctx.createOscillator();
        const level = ctx.createGain();
        thump.frequency.setValueAtTime(150, now);
        thump.frequency.exponentialRampToValueAtTime(70, now + .12);
        level.gain.setValueAtTime(0, now);
        level.gain.linearRampToValueAtTime(.6 * .35, now + .006);
        level.gain.exponentialRampToValueAtTime(.001, now + .22);
        thump.connect(level).connect(this.dryBus);
        thump.start(now);
        thump.stop(now + .24);
    }

    setInstrument(instrument) {
        this.instrument = instrument;
        this.#warmUp(instrument);
        if (!this.scoreVoices) return;
        for (const [voice, lane] of this.scoreVoices) {
            lane.gain.setTargetAtTime(Number(voice === instrument), this.currentTime, .008);
        }
    }

    moveListener(view, aspect, locate) {
        this.listenerView = {view, aspect, locate};
        this.nature?.move?.(view, aspect, locate);
    }

    // Where the track of a landscape is right now, or null while it is not heard.
    ambiencePosition(world) {
        return this.nature?.world === world ? this.nature.position() : null;
    }

    // timing: {delay, rise} seconds for a slow swell in, {fall} seconds for a slow fade out,
    // and {from} for where in the track to begin.
    setAmbience(world, enabled, onError, timing) {
        this.nature?.stop(timing?.fall);
        this.nature = null;
        if (!enabled) return;

        const ctx = this.#ensureContext();
        if (ctx) this.nature = startNatureAudio(ctx, this.compressor, world, onError, timing);
        else onError();
        if (this.listenerView) this.nature?.move?.(this.listenerView.view, this.listenerView.aspect, this.listenerView.locate);
    }
}
