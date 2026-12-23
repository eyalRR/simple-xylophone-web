// The film asks its viewer not to touch the screen, so a phone would lock before the first
// scene. Keep the screen on while it plays, wherever the browser allows that.
export function createAwake() {
    let wanted = false, lock = null, asking = false;
    async function update() {
        if (!wanted || document.hidden) {
            const held = lock;
            lock = null;
            await held?.release().catch(() => {});
            return;
        }
        if (lock || asking || !navigator.wakeLock) return;
        asking = true;
        try {
            const held = await navigator.wakeLock.request('screen');
            held.addEventListener('release', () => { if (lock === held) lock = null; });
            lock = held;
        } catch { /* Low battery, or a frame without permission. */ }
        asking = false;
        if (!wanted) void update();
    }
    document.addEventListener('visibilitychange', () => void update());
    return next => {
        wanted = next;
        void update();
    };
}
