// Coordinates in the two original paintings, wide and tall. Both the brush and lens use this map.
export const subjects = {
    bamboo: {
        shoal: [[1120,650], [450,729]],
        lilies: [[728,690], [276,786]],
        landing: [[956,512], [465,604]],
        shallows: [[557,734], [187,840]],
        bank: [[406,661], [139,919]],
        meadow: [[1064,813], [512,931]],
        swifts: [[1160,166], [421,223]],
    },
    sunset: {
        shoal: [[1000,640], [400,760]],
        bank: [[226,699], [176,1012]],
        swifts: [[560,262], [150,392]],
        lighthouse: [[1331,386], null],
    },
    alpine: {
        shoal: [[900,660], [360,760]],
        shallows: [[330,664], [470,846]],
        bank: [[1372,592], [150,922]],
        swifts: [[640,196], [300,214]],
        cabin: [[597,474], [33,558]],
    },
    sakura: {
        shoal: [[1120,640], [460,740]],
        lilies: [[760,690], [290,790]],
        shallows: [[470,684], [160,846]],
        bridge: [[650,478], [150,564]],
    },
};

// These travel through the scene, so their place comes from its clock: a flock that crosses
// the sky, and the ones that never leave it.
const flocks = {bamboo: 9, sunset: 5, alpine: 5};
const wanderers = {sunset: ['boat'], sakura: ['butterflies']};
const roams = name => name === 'boat' || name === 'butterflies';
// How wide each subject is, and how much of the painting its close-up shows. Both are in the
// painting's own units. A subject never fills more than a third of the frame.
export const frames = {
    shoal: [34, 210], lilies: [48, 160], landing: [32, 110], shallows: [44, 150], bank: [60, 200],
    meadow: [18, 84], swifts: [12, 140], lighthouse: [32, 170], cabin: [40, 170], bridge: [130, 400],
    boat: [42, 150], butterflies: [12, 170], herons: [99, 300],
};
// The flock's leader flies ahead of its middle.
const trail = 40;

export function fishPosition(time, phase) {
    const angle = time * .19 + phase;
    return {x: 43 * Math.cos(angle), y: 12 * Math.sin(angle)};
}

const bound = (v, zoom) => Math.min(0, Math.max(1 - zoom, v));

// One pixel of the painting, as a share of the screen's height.
const paintingScale = aspect => aspect <= 2/3 ? Math.max(aspect / 640, 1 / 1160) : Math.max(aspect / 1680, 1 / 984);

// Travellers need the scene's clock. `ahead` asks where they will be in a few seconds.
export function whereabouts(name, aspect, world, flight, ahead = 0) {
    return roams(name) ? {...flight(ahead, name), scale: paintingScale(aspect)} : position(name, aspect, world);
}

// What this painting has to show. Some landmarks stand outside the tall one.
export function present(world, aspect) {
    const tall = Number(aspect <= 2/3);
    return [...Object.keys(subjects[world]).filter(name => subjects[world][name][tall]), ...wanderers[world] ?? []];
}

export function position(name, aspect, world = 'bamboo') {
    const tall = aspect <= 2/3;
    const [w,h] = tall ? [640,1160] : [1680,984];
    const [x,y] = subjects[world][name][Number(tall)];
    const scale = paintingScale(aspect);
    return {x: .5 + (x - w/2)*scale/aspect, y: .5 + (y - h/2)*scale, scale};
}

// The creature under a finger, in the coordinates of the current view.
export function subjectAt(point, view, aspect, reach, world = 'bamboo', flight) {
    let nearest = null, best = 1;
    for (const name of present(world, aspect)) {
        const {x, y, scale} = whereabouts(name, aspect, world, flight);
        const dx = (view.x + view.zoom * x - point.x) * aspect;
        const dy = view.y + view.zoom * y - point.y;
        const distance = Math.hypot(dx, dy) / Math.max(reach, 46 * scale * view.zoom);
        if (distance < best) [nearest, best] = [name, distance];
    }
    return nearest;
}

export function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t*t*t*(10 + t*(6*t-15));
}

// Integrate local time instead of multiplying the scene clock, so changing
// speed never skips a wing beat or rewinds the flight path.
export function insectClock() {
    let time = 0, dwell = 0, speed = 1;
    return (dt, view, aspect, world = 'bamboo') => {
        if (!subjects[world].lilies) return time += dt;
        const p = position('lilies', aspect, world);
        const x = view.x + view.zoom*p.x;
        const y = view.y + view.zoom*p.y;
        const focused = view.zoom > 3 && Math.abs(x-.5) < .28 && Math.abs(y-.5) < .28;
        dwell = focused ? dwell+dt : 0;
        const slow = ease(dwell/2.5) * (1-ease((dwell-10)/3));
        const target = 1 - .8*slow;
        speed += (target-speed) * (1-Math.exp(-dt/.32));
        time += dt*speed;
        return time;
    };
}

// A still frame around a subject, with its landscape still in view.
export function closeUp(name, aspect, world = 'bamboo', flight, ahead = 0) {
    const flying = name === 'herons';
    const at = flying ? flight(ahead) : whereabouts(name, aspect, world, flight, ahead);
    const scale = at.scale ?? paintingScale(aspect);
    const zoom = Math.max(1, aspect / scale / frames[name][1]);
    const x = flying ? at.x - trail * at.unit : at.x;
    return {zoom, x: bound(.5 - zoom * x, zoom), y: bound(.5 - zoom * at.y, zoom)};
}

// Whether a flock crosses the middle of the painting while a still frame waits for it.
export function crossing(world, flight, from, to) {
    if (!flocks[world]) return false;
    const [start, middle, end] = [from, (from + to) / 2, to].map(ahead => flight(ahead));
    const x = middle.x - trail * middle.unit;
    return start.x < middle.x && middle.x < end.x && x > .2 && x < .8 && middle.y > .035 && middle.y < .96;
}

// The one movement through the landscape, for a player who asks to come closer. It never
// covers more than `pace` doublings of distance in a second.
export const pace = .5;
export function glide(from, to) {
    const doublings = Math.abs(Math.log2(to.zoom / from.zoom));
    const pan = Math.hypot(to.x - from.x, to.y - from.y);
    const seconds = Math.max(5, 1.875 * doublings / pace, Math.min(12, pan * 5));
    const level = Math.abs(to.zoom - from.zoom) < .05 * from.zoom;
    return {seconds, frame(progress) {
        if (progress <= 0) return from;
        if (progress >= 1) return to;
        const k = ease(progress);
        const zoom = from.zoom * (to.zoom / from.zoom) ** k;
        // Close in on one fixed point, so nothing sweeps sideways.
        const part = level ? k : (zoom - from.zoom) / (to.zoom - from.zoom);
        return {zoom, x: bound(from.x + (to.x - from.x) * part, zoom), y: bound(from.y + (to.y - from.y) * part, zoom)};
    }};
}
