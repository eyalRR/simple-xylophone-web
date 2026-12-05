const FIELD_TRACKS = {bamboo:'stream', sunset:'waves', alpine:'wind', sakura:'birds'};

export function startNatureAudio(ctx, destination, world, onError) {
    const player = new Audio('./assets/audio/' + FIELD_TRACKS[world] + '.mp3');
    player.loop = true;
    const localFile = location.protocol === 'file:';
    const gain = ctx.createGain();
    let stopped = false;
    if (localFile) {
        player.volume = .34;
    } else {
        ctx.createMediaElementSource(player).connect(gain).connect(destination);
        gain.gain.value = 0;
        player.addEventListener('playing', () => {
            if (!stopped) gain.gain.setTargetAtTime(.34, ctx.currentTime, .28);
        });
    }
    player.play().catch(() => { if (!stopped) onError(); });
    return () => {
        stopped = true;
        gain.gain.setTargetAtTime(0, ctx.currentTime, .1);
        setTimeout(() => {
            player.pause();
            player.removeAttribute('src');
            player.load();
            gain.disconnect();
        }, localFile ? 0 : 550);
    };
}
