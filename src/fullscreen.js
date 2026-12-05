export function toggleFullscreenLandscape(updateViewport) {
    try {
        const root = document.documentElement;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
            const req = root.requestFullscreen || root.webkitRequestFullscreen;
            if (req) {
                const p = req.call(root);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
            if (screen.orientation && typeof screen.orientation.lock === 'function') {
                screen.orientation.lock('landscape').catch(() => {});
            }
        } else {
            const exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) {
                const p = exit.call(document);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            }
        }
    } catch (err) {
        // Safe no-op in restricted iframes / iOS Safari
    }
    setTimeout(updateViewport, 150);
    setTimeout(updateViewport, 400);
}
