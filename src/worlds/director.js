// Coordinates in the two original paintings, wide and tall. Both the brush and lens use this map.
export const subjects = {
    bamboo: {
        shoal: [[1120,650], [450,729]],
        lilies: [[728,690], [276,786]],
        landing: [[956,512], [465,604]],
        shallows: [[557,734], [187,840]],
        bank: [[406,661], [139,919]],
        meadow: [[953,813], [384,931]],
        swifts: [[1160,166], [421,223]],
    },
    sunset: {
        shoal: [[1000,640], [400,760]],
        bank: [[226,699], [170,924]],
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
// Landmarks and wanderers: how close to come, and the width to keep in the frame.
const portraits = {lighthouse: [9, 130], cabin: [10, 120], bridge: [6, 210], boat: [9, 120], butterflies: [6, 210]};

export function fishPosition(time, phase) {
    const angle = time * .19 + phase;
    return {x: 43 * Math.cos(angle), y: 12 * Math.sin(angle)};
}

const overview = {zoom: 1, x: 0, y: 0};
const depths = {shoal: 9.2, lilies: 14, landing: 24, shallows: 11, bank: 12, meadow: 19, swifts: 9, herons: 9};
const bound = (v, zoom) => Math.min(0, Math.max(1 - zoom, v));

// One pixel of the painting, as a share of the screen's height.
const paintingScale = aspect => aspect <= 2/3 ? Math.max(aspect / 640, 1 / 1160) : Math.max(aspect / 1680, 1 / 984);

function whereabouts(name, aspect, world, flight) {
    return roams(name) ? {...flight(0, name), scale: paintingScale(aspect)} : position(name, aspect, world);
}

// What this painting has to show. Some landmarks stand outside the tall one.
function present(world, aspect) {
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

function ease(value) {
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
        const focused = view.zoom > 6 && Math.abs(x-.5) < .28 && Math.abs(y-.5) < .28;
        dwell = focused ? dwell+dt : 0;
        const slow = ease(dwell/2.5) * (1-ease((dwell-10)/3));
        const target = 1 - .8*slow;
        speed += (target-speed) * (1-Math.exp(-dt/.32));
        time += dt*speed;
        return time;
    };
}

function approachSeconds(aspect, view) {
    return aspect <= 2/3 && view.zoom > 12 ? 26 : 18;
}

// Only completed observations consume a place in the round. An interrupted
// approach is eligible again. A flock must remain visible through the hold.
export function createDirector(random = Math.random, world = 'bamboo') {
    const seen = new Set();
    let last = null, count = 0, sinceFlight = 7;
    function choose(aspect, time, flight, view) {
        const visible = present(world, aspect).filter(name => {
            const {x,y} = whereabouts(name, aspect, world, flight);
            return x > .015 && x < .985 && y > .015 && y < .985;
        });
        const approach = approachSeconds(aspect,view);
        const arrival = flocks[world] && flight(approach), departure = flocks[world] && flight(approach+11);
        if (arrival && sinceFlight >= Math.min(6, visible.length - 1) && arrival.x > Math.max(.16, 70*arrival.unit) && departure.x < .92 &&
            departure.x > arrival.x && arrival.y > .035 && arrival.y < .96) return 'herons';

        // A short flight window takes precedence over the usual pullback.
        if (count >= 2 || last === 'herons') return null;
        if (visible.every(name => seen.has(name))) seen.clear();
        const pool = visible.filter(name => !seen.has(name));
        const start = {x:(.5-view.x)/view.zoom, y:(.5-view.y)/view.zoom};
        return pool.map(name => {
            const p = whereabouts(name,aspect,world,flight);
            const distance = Math.hypot(p.x-start.x,p.y-start.y);
            const at = time + (count ? 24 : 19);
            // Match the animation clocks for a head lift, dip or wing beat.
            const event = name === 'meadow' ? Math.sin(at*.98)
                : name === 'bank' ? Math.sin(at*.68)
                : name === 'swifts' ? Math.cos(at*.6)**2
                : name === 'shoal' ? Math.cos(at*.19+.25) : 0;
            const priority = name === 'meadow' || name === 'landing' ? .42 : 0;
            const cost = (count ? distance : 0) - priority - .18*event +
                random()*.37 + (last === name ? 2 : 0);
            return {name, cost};
        }).sort((a,b) => a.cost-b.cost)[0]?.name ?? null;
    }
    function complete(name) {
        if (name === 'herons') sinceFlight = 0;
        else if (name) {
            seen.add(name);
            sinceFlight++;
        }
        if (name) last = name;
        else if (last === 'herons') last = null;
        count = name ? count+1 : 0;
    }
    return {choose, complete};
}

export function journey(from, name, aspect, variation = 0, flight, world = 'bamboo') {
    const macro = name === 'lilies';
    const portrait = aspect < 1;
    const trackingFish = name === 'shoal';
    const flying = name === 'herons', roaming = roams(name);
    const approach = approachSeconds(aspect,from);
    const target = flying ? flight(approach) : name && whereabouts(name, aspect, world, flight);
    const width = (name && !flying) ? aspect / target.scale : 0;
    const depth = flying ? Math.min(flocks[world], 1/(target.unit*99))
        : macro ? Math.min(14, width/53)
        : trackingFish ? Math.min(9.2, width/87)
        : name === 'landing' ? Math.min(24, width/32)
        : portraits[name] ? Math.min(portraits[name][0], width/portraits[name][1])
        : name === 'shallows' ? Math.min(11, width/62)
        : depths[name];
    const zoom = name ? Math.max(1.2, depth + variation*.12) : 1;
    const startX = (.5 - from.x) / from.zoom, startY = (.5 - from.y) / from.zoom;
    const distance = target ? Math.hypot(target.x-startX, target.y-startY) : 0;
    const crossing = zoom > 1 && from.zoom > 1;
    const seconds = flying ? approach : macro ? 24 : crossing ? Math.min(35, 21 + distance*19)
        : 15 + 2*Math.log(Math.max(zoom, from.zoom));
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
    const track = flying ? 10 : name === 'swifts' || roaming ? 8 : 0;
    function frame(progress, time) {
        if (progress <= 0) return from;
        if (!name && (progress >= 1 || from.zoom === 1)) return overview;
        const u = Math.min(progress, 1);
        // Let the subject fly on as the camera coasts to a stop over two seconds.
        const brake = track ? Math.max(0, Math.min(2, (progress-1)*seconds - track + 2)) : 0;
        const lag = brake*brake/4;
        // Smooth velocity and acceleration at both ends. Ease away from the
        // shore on long traverses, keeping the travel inside the artwork.
        // Bring the lily into view before pushing through the last few metres.
        const k = ease(u);
        // Open the meadow out before tilting up to the flock.
        const rising = flying && approach > 18;
        const focus = rising ? ease((u-.22)/.56) : macro && crossing ? ease(u/.89) : crossing ? ease(u/.85) : k;
        const arc = 4*k*(1-k);
        const z = crossing && bridge < Math.min(from.zoom, zoom)
            ? from.zoom * (bridge/from.zoom)**ease(u/.51) * (zoom/bridge)**ease((u-.41)/.59)
            : from.zoom * (zoom/from.zoom)**k;
        let x = target?.x ?? startX, y = target?.y ?? startY;
        if (flying) {
            // Aim ahead until the flock enters. Follow the leader at full
            // depth with room in front of its bill and for the trailing bird.
            const ahead = seconds*(1-u);
            const bird = flight(ahead-lag);
            // Project back from the known arrival, never across a wrap.
            x = bird.x - bird.unit*(21 + 5.4*ahead*ease(u));
            y = bird.y - bird.unit*aspect*2;
        }
        if (roaming) ({x, y} = flight(-lag, name));
        if (name === 'meadow') {
            x += (portrait ? 13 : 10)*target.scale/aspect;
            y -= 3*target.scale;
        }
        if (name === 'landing') {
            x += (portrait ? 4.8 : 2)*target.scale/aspect;
            y -= 2.5*target.scale;
        }
        if (name === 'bank') y -= 8*target.scale;
        if (name === 'swifts') {
            x += 32*target.scale/aspect*Math.sin((time-lag)*.135-.18);
            y += 6*target.scale*Math.cos((time-lag)*.135-.18);
        }
        if (macro) {
            x += (portrait ? 0 : 14) * target.scale / aspect;
            y -= (portrait ? .066 : .11) / zoom;
        }
        if (trackingFish) {
            // Set the pavilion above the fish with room for its reflection.
            if (portrait) {
                y -= .119 / zoom;
                x += .012 / zoom;
            }
            // Ease the tracking into a still frame before the observation.
            const fish = fishPosition(time - 1.1, .25);
            const tail = Math.min(1, (1-u)*4);
            const weight = .42 * target.scale * ease(tail);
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
            const curve = (rising ? 0 : bow) * arc * Math.max(0, 1-4*anchor*anchor);
            return bound((1-z) * (.5+anchor+curve), z);
        }
        if (!name) {
            const pull = (z-1)/(from.zoom-1);
            return {zoom:z, x:bound(from.x*pull,z), y:bound(from.y*pull,z)};
        }
        return {zoom:z, x:offset(startX,x,lakePass ? .112 : bend), y:offset(startY,y,lakePass ? .08 : -.03 + bend)};
    }
    return {seconds, frame, track};
}
