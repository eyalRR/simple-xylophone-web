const FIELD_TRACKS = {bamboo:'stream', sunset:'waves', alpine:'wind', sakura:'birds'};
const LEVEL = .34;

// timing.delay/timing.rise (seconds) swell the track in linearly; without them it fades in quickly.
export function startNatureAudio(ctx, destination, world, onError, timing) {
    const player = new Audio('./assets/audio/' + FIELD_TRACKS[world] + '.mp3');
    player.loop = true;
    const localFile = location.protocol === 'file:';
    const gain = ctx.createGain();
    const swell = timing?.rise ? {at: ctx.currentTime + (timing.delay || 0), rise: timing.rise} : null;
    let stopped = false;
    let ramp = 0;
    // file:// pages cannot route media through Web Audio, so step the element volume instead.
    function rampVolume(to, seconds, wait = 0) {
        clearInterval(ramp);
        const from = player.volume;
        const begin = performance.now() + wait * 1000;
        ramp = setInterval(() => {
            const x = Math.max(0, Math.min(1, (performance.now() - begin) / (seconds * 1000)));
            player.volume = from + (to - from) * x;
            if (x === 1) clearInterval(ramp);
        }, 50);
    }
    if (localFile) {
        if (swell) {
            player.volume = 0;
            rampVolume(LEVEL, swell.rise, timing.delay || 0);
        } else player.volume = LEVEL;
    } else {
        ctx.createMediaElementSource(player).connect(gain).connect(destination);
        gain.gain.value = 0;
        player.addEventListener('playing', () => {
            if (stopped) return;
            if (swell) {
                const at = Math.max(ctx.currentTime, swell.at);
                gain.gain.cancelScheduledValues(ctx.currentTime);
                gain.gain.setValueAtTime(0, at);
                gain.gain.linearRampToValueAtTime(LEVEL, at + swell.rise);
            } else gain.gain.setTargetAtTime(LEVEL, ctx.currentTime, .28);
        });
    }
    player.play().catch(() => { if (!stopped) onError(); });
    return (fall) => {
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
        }, fall ? fall * 1000 + 50 : localFile ? 0 : 550);
    };
}
