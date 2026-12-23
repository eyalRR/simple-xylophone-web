// Loads the landscape worker from its module in development and from the bundled text in
// the package, which also opens directly from disk.
export function createWorker() {
    if (!window.OffscreenCanvas || !window.Worker) return null;
    if (typeof VALLEY_WORKER !== 'string') return new Worker('./src/worlds/valley-worker.js', {type: 'module'});
    const url = URL.createObjectURL(new Blob([VALLEY_WORKER], {type: 'text/javascript'}));
    try { return new Worker(url); } finally { URL.revokeObjectURL(url); }
}
