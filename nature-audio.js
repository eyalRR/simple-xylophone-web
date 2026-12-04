/* Short, overlapping envelopes put each call or gust at its own stereo position. */
function startNatureAudio(ctx, noise, destination, world) {
    const bus = ctx.createGain();
    bus.connect(destination);
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + .5);
    const timers = [];
    const sources = new Set();
    const between = (low, high) => low + Math.random() * (high - low);

    function sound(kind, delay, length, from, to, volume, pan, attack) {
        const at = ctx.currentTime + delay;
        const envelope = ctx.createGain();
        const source = kind === 'noise' ? ctx.createBufferSource() : ctx.createOscillator();
        let voice = source;
        if (kind === 'noise') {
            source.buffer = noise;
            source.loop = true;
            voice = ctx.createBiquadFilter();
            voice.type = 'bandpass';
            voice.Q.value = .68;
            source.connect(voice);
        } else {
            source.type = kind;
        }
        voice.frequency.setValueAtTime(from, at);
        voice.frequency.exponentialRampToValueAtTime(to, at + length * .8);
        envelope.gain.setValueAtTime(.00001, at);
        envelope.gain.exponentialRampToValueAtTime(volume, at + length * attack);
        envelope.gain.exponentialRampToValueAtTime(.00001, at + length);
        voice.connect(envelope);
        if (ctx.createStereoPanner) {
            const position = ctx.createStereoPanner();
            position.pan.value = pan;
            envelope.connect(position).connect(bus);
        } else envelope.connect(bus);
        sources.add(source);
        source.onended = () => sources.delete(source);
        source.start(at);
        source.stop(at + length + .03);
    }

    function repeat(slot, action, min, max) {
        action();
        timers[slot] = setTimeout(() => repeat(slot, action, min, max), between(min, max) * 1000);
    }

    const side = () => between(-.78, .78);
    if (world === 'sunset') {
        repeat(0, () => {
            const pan = side();
            sound('noise', 0, 6.4, 170, 890, .19, pan, .48);
            sound('noise', 2.8, 3.7, 2300, 530, .085, -pan, .19);
        }, 4.6, 7.1);
        repeat(1, () => sound('triangle', .9, .68, between(920,1200), 570, .014, side(), .32), 7, 13);
    } else if (world === 'alpine') {
        repeat(0, () => sound('noise', 0, 7, between(190,320), 600, .12, side(), .54), 4, 6);
        repeat(1, () => {
            const pitch = between(440,550), pan = side();
            sound('sine', .4, .57, pitch, pitch*.78, .029, pan, .21);
            sound('sine', 1.1, .7, pitch*.83, pitch*.72, .019, pan, .24);
        }, 5, 9);
    } else if (world === 'sakura') {
        repeat(0, () => sound('noise', 0, 4.5, 1150, 2350, .056, side(), .43), 3, 5.3);
        repeat(1, () => {
            const pitch=between(1850,2450), pan=side();
            for (let i=0; i<3; i++) sound('sine', .3+i*.19, .14, pitch*(1+i*.09), pitch*.82, .022, pan, .2);
        }, 2.2, 5.6);
    } else {
        repeat(0, () => sound('noise', 0, 3.8, 680, 1500, .07, side(), .36), 2.2, 3.6);
        repeat(1, () => {
            const pan=side(), pitch=between(950,1550);
            sound('sine', .12, .16, pitch, pitch*.58, .042, pan, .09);
            sound('sine', .38, .12, pitch*1.25, pitch*.68, .028, pan*.8, .08);
        }, .85, 2.7);
    }
    return () => {
        timers.forEach(clearTimeout);
        bus.gain.cancelScheduledValues(ctx.currentTime);
        bus.gain.setTargetAtTime(0, ctx.currentTime, .06);
        for (const source of sources) source.stop(ctx.currentTime + .32);
        setTimeout(() => bus.disconnect(), 400);
    };
}

