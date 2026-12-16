// Red and green encode the sampling offset of the background. The central
// surface is flat. Only a narrow band along the rounded rim bends the light.
function lensMap(width, height, radius) {
    // Half-resolution map cuts per-pixel work by 75% while feImage stretches smoothly.
    const scale = 0.5;
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const r = radius * scale;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(w, h);
    const rim = Math.min(11 * scale, r);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const dx = x + .5 - w / 2;
            const dy = y + .5 - h / 2;
            const nx = Math.max(0, Math.abs(dx) - w / 2 + r);
            const ny = Math.max(0, Math.abs(dy) - h / 2 + r);
            const distance = Math.hypot(nx, ny);
            const depth = Math.max(0, r - distance);
            const bend = distance && depth < rim ? 118 * (1 - depth / rim) ** 2 / distance : 0;
            const offset = (y * w + x) * 4;
            pixels.data[offset] = 128 - Math.sign(dx) * nx * bend;
            pixels.data[offset + 1] = 128 - Math.sign(dy) * ny * bend;
            pixels.data[offset + 3] = 255;
        }
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas.toDataURL();
}

function svgElement(name, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
}

export function initGlass() {
    if (!CSS.supports('backdrop-filter', 'url(#lens)') || !window.ResizeObserver) return;
    const controls = document.querySelectorAll(
        '.studio-head, .studio-chrome, .studio-worlds, #world-picker, .recorder-tools button'
    );
    const svg = svgElement('svg', {width: 0, height: 0, 'aria-hidden': true});
    svg.style.position = 'absolute';
    const defs = svgElement('defs', {});
    svg.append(defs);
    document.body.append(svg);

    // One small displacement map per visible control, batched per frame and skipped if unchanged.
    const pending = new Set();
    const lastSize = new WeakMap();
    let frame = null;

    function refreshControl(target) {
        const width = target.offsetWidth;
        const height = target.offsetHeight;
        if (!width || !height || !target.closest('.studio-chrome')) return;
        if (getComputedStyle(target, '::before').content === 'none') return;
        const radius = Math.min(parseFloat(getComputedStyle(target).borderTopLeftRadius), width / 2, height / 2);
        if (!radius) return;
        const sizeKey = `${width}x${height}x${Math.round(radius * 10)}`;
        if (lastSize.get(target) === sizeKey) return;
        lastSize.set(target, sizeKey);
        const id = target.dataset.lens;
        let filter = defs.querySelector('#' + id);
        if (!filter) {
            filter = svgElement('filter', {id, x: 0, y: 0, width: '100%', height: '100%', 'color-interpolation-filters': 'sRGB'});
            filter.append(
                svgElement('feImage', {width: '100%', height: '100%', preserveAspectRatio: 'none', result: 'lens'}),
                svgElement('feDisplacementMap', {in: 'SourceGraphic', in2: 'lens', scale: 24, xChannelSelector: 'R', yChannelSelector: 'G'})
            );
            defs.append(filter);
        }
        filter.firstElementChild.setAttribute('href', lensMap(width, height, radius));
        target.style.setProperty('--refraction', 'url(#' + id + ')');
    }

    const observer = new ResizeObserver(entries => {
        for (const {target} of entries) pending.add(target);
        if (frame !== null) return;
        frame = requestAnimationFrame(() => {
            frame = null;
            for (const target of pending) refreshControl(target);
            pending.clear();
        });
    });
    controls.forEach((element, index) => {
        element.dataset.lens = 'studio-lens-' + index;
        observer.observe(element);
    });
}
