// Coordinates in the two original paintings. Both the brush and lens use this map.
export const subjects = {
    shoal: [[1120,650], [450,729]],
    lilies: [[728,690], [276,786]],
    landing: [[956,512], [465,604]],
    shallows: [[557,734], [187,840]],
    bank: [[406,661], [139,919]],
    meadow: [[953,813], [384,931]],
    swifts: [[1160,166], [421,223]],
};

export function fishPosition(time, phase) {
    const angle = time * .19 + phase;
    return {x: 43 * Math.cos(angle), y: 12 * Math.sin(angle)};
}

const overview = {zoom: 1, x: 0, y: 0};
const depths = {shoal: 3.65, lilies: 4.1, landing: 3, shallows: 3.9, bank: 3.6, meadow: 3.9, swifts: 2.2};
const bound = (v, zoom) => Math.min(0, Math.max(1 - zoom, v));

function position(name, aspect) {
    const tall = aspect <= 2/3;
    const [w,h] = tall ? [640,1160] : [1680,984];
    const [x,y] = subjects[name][Number(tall)];
    const scale = Math.max(aspect / w, 1 / h);
    return {x: .5 + (x - w/2)*scale/aspect, y: .5 + (y - h/2)*scale, scale};
}

// A visit has a quiet approach, a fixed observation, then a neighbouring
// subject. Pull back between visits so distant crossings stay unhurried.
export function itinerary(aspect, recent, random = Math.random) {
    const visible = Object.keys(subjects).filter(name => {
        const {x,y} = position(name, aspect);
        return x > .065 && x < .935 && y > .065 && y < .935;
    });
    const previous = recent.at(-1);
    if (previous && recent.length % 3 === 2) return null;
    const candidates = visible.filter(name => !recent.slice(-5).includes(name));
    const pool = candidates.length ? candidates : visible.filter(name => name !== previous);
    if (!recent.length && visible.includes('shoal')) return 'shoal';
    if (!pool.length) return null;
    if (!previous) return pool[Math.floor(random()*pool.length)];
    const start = position(previous, aspect);
    return pool.map(name => {
        const p = position(name, aspect);
        return {name, cost: Math.hypot(p.x-start.x,p.y-start.y) + random()*.14};
    }).sort((a,b) => a.cost-b.cost)[0].name;
}

export function journey(from, name, aspect, variation = 0) {
    const depth = name === 'shoal' && aspect > 1.4 ? 4.12 : depths[name];
    const zoom = name ? depth + variation * .12 : 1;
    const target = name && position(name, aspect);
    const startX = (.5 - from.x) / from.zoom, startY = (.5 - from.y) / from.zoom;
    const distance = target ? Math.hypot(target.x-startX, target.y-startY) : 0;
    const crossing = zoom > 1 && from.zoom > 1;
    const seconds = crossing ? Math.min(35, 13 + distance*34) : 16 + 3 * Math.abs(variation);
    const lift = crossing ? Math.min(.86, distance*1.5) : 0;
    function frame(progress, time) {
        if (progress <= 0) return from;
        if (!name && (progress >= 1 || from.zoom === 1)) return overview;
        const u = Math.min(progress, 1);
        // Smooth velocity and acceleration at both ends. Ease away from the
        // shore on long traverses, keeping the travel inside the artwork.
        const k = u*u*u*(10 + u*(6*u-15));
        const arc = 4*k*(1-k);
        const z = Math.max(1, from.zoom * (zoom/from.zoom)**k - lift*arc);
        let x = target?.x ?? startX, y = target?.y ?? startY;
        if (name === 'shoal') {
            // Ease the tracking into a still frame before the observation.
            const fish = fishPosition(time - 1.1, .25);
            const tail = Math.min(1, (1-u)*4);
            const weight = .42 * target.scale * tail*tail*(3-2*tail);
            x += fish.x * weight / aspect;
            y += fish.y * weight;
        }
        // Interpolate the crop in image space, keeping the point of interest
        // stationary during a push in or a pull back to the original view.
        const travel = from.zoom === 1 && zoom > 1 ? (1-1/z)/(1-1/zoom) : k;
        if (!name) {
            const pull = (z-1)/(from.zoom-1);
            return {zoom:z, x:bound(from.x*pull,z), y:bound(from.y*pull,z)};
        }
        const cx = startX + (x-startX)*travel;
        const cy = startY + (y-startY)*travel - .022*arc;
        return {zoom:z, x:bound(.5-cx*z,z), y:bound(.5-cy*z,z)};
    }
    return {seconds, frame};
}
