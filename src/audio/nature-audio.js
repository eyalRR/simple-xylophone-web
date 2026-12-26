import {createCloseUps} from './close-ups.js';
import {createSoundscape} from './valley-sound.js';

const FIELD_TRACKS = {bamboo:'stream', sunset:'waves', alpine:'wind', sakura:'birds'};
const LEVEL = .34;

// timing.delay/timing.rise (seconds) swell the track in linearly; without them it fades in quickly.
export function startNatureAudio(ctx, destination, world, onError, timing) {
    const player = new Audio('./assets/audio/' + FIELD_TRACKS[world] + '.mp3');
    player.loop = true;
    // The surf joins the waves already on the screen instead of starting them over.
    if (timing?.from) {
        player.addEventListener('loadedmetadata', () => {
            player.currentTime = timing.from % player.duration;
        }, {once: true});
    }
    const localFile = location.protocol === 'file:';
    const gain = ctx.createGain();
    const swell = timing?.rise ? {at: ctx.currentTime + (timing.delay || 0), rise: timing.rise} : null;
    let stopped = false;
    let ramp = 0, bedRamp = 0;
    let bed = 1, envelope = LEVEL, target = 1;
    const base = ctx.createGain();
    function setBed(value) {
        if (!localFile) {
            base.gain.setTargetAtTime(value, ctx.currentTime, .65);
            return;
        }
        target = value;
        if (bedRamp) return;
        bedRamp = setInterval(() => {
            bed += (target-bed)*.074;
            if (Math.abs(target-bed) < .001) {
                bed = target;
                clearInterval(bedRamp);
                bedRamp = 0;
            }
            player.volume = envelope * bed;
        }, 50);
    }
    const closeUps = createCloseUps(ctx, destination, world);
    const spatial = world === 'bamboo' ? createSoundscape(ctx, destination, setBed) : null;
    // file:// pages cannot route media through Web Audio, so step the element volume instead.
    function rampVolume(to, seconds, wait = 0) {
        clearInterval(ramp);
        const from = envelope;
        const begin = performance.now() + wait * 1000;
        ramp = setInterval(() => {
            const x = Math.max(0, Math.min(1, (performance.now() - begin) / (seconds * 1000)));
            envelope = from + (to - from) * x;
            player.volume = envelope * bed;
            if (x === 1) clearInterval(ramp);
        }, 50);
    }
    if (localFile) {
        if (swell) {
            player.volume = envelope = 0;
            rampVolume(LEVEL, swell.rise, timing.delay || 0);
        } else player.volume = LEVEL;
    } else {
        ctx.createMediaElementSource(player).connect(gain).connect(base).connect(destination);
        gain.gain.value = 0;
        // Only the first start fades in. The event also fires at every loop and after every
        // network stall, where fading in again would cut the sound.
        player.addEventListener('playing', () => {
            if (stopped) return;
            if (swell) {
                const at = Math.max(ctx.currentTime, swell.at);
                gain.gain.cancelScheduledValues(ctx.currentTime);
                gain.gain.setValueAtTime(0, at);
                gain.gain.linearRampToValueAtTime(LEVEL, at + swell.rise);
            } else gain.gain.setTargetAtTime(LEVEL, ctx.currentTime, .28);
        }, {once: true});
    }
    player.play().catch(() => { if (!stopped) onError(); });
    function stop(fall) {
        clearInterval(bedRamp);
        closeUps.stop(fall);
        spatial?.stop(fall);
        stopped = true;
        const now = ctx.currentTime;
        if (localFile) {
            if (fall) rampVolume(0, fall);
        } else if (fall) {
            gain.gain.cancelScheduledValues(now);
            gain.gain.setValueAtTime(gain.gain.value, now);
            gain.gain.linearRampToValueAtTime(0, now + fall);
        } else gain.gain.setTargetAtTime(0, now, .1);
        setTimeout(() => {
            clearInterval(ramp);
            player.pause();
            player.removeAttribute('src');
            player.load();
            gain.disconnect();
            base.disconnect();
        }, fall ? fall * 1000 + 50 : localFile ? 0 : 550);
    }
    return {
        stop, world,
        move(view, aspect, locate) {
            spatial?.move(view, aspect);
            closeUps.move(view, aspect, locate);
        },
        // Seconds into the track as they leave the speaker, or null while it is not running.
        position: () => stopped || player.paused || player.seeking || player.readyState < 3 ? null
            : player.currentTime - (localFile ? 0 : ctx.outputLatency || 0),
    };
}
