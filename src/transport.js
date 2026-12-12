export function createTransport() {
    let active;

    return {
        claim(owner, stop) {
            const previous = active;
            active = {owner, stop};
            if (previous && previous.owner !== owner) previous.stop();
        },
        stop() { active?.stop(); },
        release(owner) {
            if (active?.owner === owner) active = null;
        },
    };
}
