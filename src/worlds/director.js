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

export function position(name, aspect) {
    const tall = aspect <= 2/3;
    const [w,h] = tall ? [640,1160] : [1680,984];
    const [x,y] = subjects[name][Number(tall)];
    const scale = Math.max(aspect / w, 1 / h);
    return {x: .5 + (x - w/2)*scale/aspect, y: .5 + (y - h/2)*scale, scale};
}

function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t*t*t*(10 + t*(6*t-15));
}

// Integrate local time instead of multiplying the scene clock, so changing
// speed never skips a wing beat or rewinds the flight path.
export function insectClock() {
    let time = 0, dwell = 0, speed = 1;
    return (dt, view, aspect) => {
        const p = position('lilies', aspect);
        const x = view.x + view.zoom*p.x;
        const y = view.y + view.zoom*p.y;
        const focused = view.zoom > 6 && Math.abs(x-.5) < .28 && Math.abs(y-.5) < .28;
        dwell = focused ? dwell+dt : 0;
        const slow = ease(dwell/2.5) * (1-ease((dwell-10)/3));
        const target = 1 - .8*slow;
        speed += (target-speed) * (1-Math.exp(-dt/.32));
        time += dt*speed;
        return time;
    };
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
    if (recent.length === 1 && previous === 'shoal' && pool.includes('lilies')) return 'lilies';
    if (!pool.length) return null;
    if (!previous) return pool[Math.floor(random()*pool.length)];
    const start = position(previous, aspect);
    return pool.map(name => {
        const p = position(name, aspect);
        return {name, cost: Math.hypot(p.x-start.x,p.y-start.y) + random()*.14};
    }).sort((a,b) => a.cost-b.cost)[0].name;
}

export function journey(from, name, aspect, variation = 0) {
    const macro = name === 'lilies';
    const portrait = aspect < 1;
    const trackingFish = name === 'shoal';
    const depth = macro ? (portrait ? Math.min(9.4, 19*aspect) : 10.6)
        : trackingFish && aspect > 1.4 ? 4.12 : depths[name];
    const zoom = name ? depth + variation * .12 : 1;
    const target = name && position(name, aspect);
    const startX = (.5 - from.x) / from.zoom, startY = (.5 - from.y) / from.zoom;
    const distance = target ? Math.hypot(target.x-startX, target.y-startY) : 0;
    const crossing = zoom > 1 && from.zoom > 1;
    const seconds = macro || from.zoom > 6 ? 24 : crossing ? Math.min(35, 13 + distance*34) : 16 + 3 * Math.abs(variation);
    // Leave swimming room for the outgoing school before committing to
    // the flower. Long crossings widen more than short local glides.
    const span = target ? Math.max(Math.abs(target.x-startX), Math.abs(target.y-startY)) : 0;
    const sharedDepth = Math.max(1.16, Math.min(3.2, (portrait ? .435 : .49) / span));
    // In a narrow portrait crop, keep the sun above the controls during
    // the handoff. Retain extra space for the fish on very narrow screens.
    const lakePass = crossing && macro && aspect <= 2/3 && span < .43;
    const panorama = lakePass ? Math.min(1.5, 3.34*aspect) : sharedDepth;
    const bridge = crossing ? Math.min(from.zoom, zoom, panorama) : 1;
    const bend = crossing && !macro ? .021 * variation : 0;
    function frame(progress, time) {
        if (progress <= 0) return from;
        if (!name && (progress >= 1 || from.zoom === 1)) return overview;
        const u = Math.min(progress, 1);
        // Smooth velocity and acceleration at both ends. Ease away from the
        // shore on long traverses, keeping the travel inside the artwork.
        // Bring the lily into view before pushing through the last few metres.
        const k = ease(u);
        const focus = macro && crossing ? ease(u/.89) : k;
        const arc = 4*k*(1-k);
        const z = crossing && bridge < Math.min(from.zoom, zoom)
            ? from.zoom * (bridge/from.zoom)**ease(u/.51) * (zoom/bridge)**ease((u-.41)/.59)
            : from.zoom * (zoom/from.zoom)**k;
        let x = target?.x ?? startX, y = target?.y ?? startY;
        if (macro) {
            x += (portrait ? 5 : 14) * target.scale / aspect;
            y -= (portrait ? .066 : .11) / zoom;
        }
        if (trackingFish) {
            // Set the pavilion above the fish with room for its reflection.
            if (portrait) {
                y -= .119 / zoom;
                x += .035 / zoom;
            }
            // Ease the tracking into a still frame before the observation.
            const fish = fishPosition(time - 1.1, .25);
            const tail = Math.min(1, (1-u)*4);
            const weight = .42 * target.scale * tail*tail*(3-2*tail);
            x += fish.x * weight / aspect;
            y += fish.y * weight;
        }
        // Interpolate inside the available pan range rather than clamping
        // the camera into a hard stop at the edge of the painting.
        function offset(start, end, bow) {
            const headroom = 1 - 1/z;
            const last = (end-.5) / (1-1/zoom);
            const first = crossing ? (start-.5) / Math.max(headroom, 1-1/from.zoom) : last;
            const anchor = first + (Math.max(-.5, Math.min(.5,last))-first)*focus;
            const curve = bow * arc * Math.max(0, 1-4*anchor*anchor);
            return bound((1-z) * (.5+anchor+curve), z);
        }
        if (!name) {
            const pull = (z-1)/(from.zoom-1);
            return {zoom:z, x:bound(from.x*pull,z), y:bound(from.y*pull,z)};
        }
        return {zoom:z, x:offset(startX,x,lakePass ? .07 : bend), y:offset(startY,y,lakePass ? .08 : -.03 + bend)};
    }
    return {seconds, frame};
}
