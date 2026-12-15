// Red and green encode the sampling offset of the background. The central
// surface is flat. Only a narrow band along the rounded rim bends the light.
function lensMap(width, height, radius) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(width, height);
    const rim = Math.min(11, radius);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const dx = x + .5 - width / 2;
            const dy = y + .5 - height / 2;
            const nx = Math.max(0, Math.abs(dx) - width / 2 + radius);
            const ny = Math.max(0, Math.abs(dy) - height / 2 + radius);
            const distance = Math.hypot(nx, ny);
            const depth = Math.max(0, radius - distance);
            const bend = distance && depth < rim ? 118 * (1 - depth / rim) ** 2 / distance : 0;
            const offset = (y * width + x) * 4;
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

    // One small displacement map per visible control, refreshed only on resize.
    const observer = new ResizeObserver(entries => {
        for (const {target} of entries) {
            const width = target.offsetWidth;
            const height = target.offsetHeight;
            if (!width || !height || !target.closest('.studio-chrome')) continue;
            if (getComputedStyle(target, '::before').content === 'none') continue;
            const radius = Math.min(parseFloat(getComputedStyle(target).borderTopLeftRadius), width / 2, height / 2);
            if (!radius) continue;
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
    });
    controls.forEach((element, index) => {
        element.dataset.lens = 'studio-lens-' + index;
        observer.observe(element);
    });
}
