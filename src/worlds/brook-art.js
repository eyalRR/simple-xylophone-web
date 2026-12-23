// The lake spills over three stone steps toward the viewer, so the stream that is heard in the
// valley is also seen. Everything is in the painting's own coordinates.
const steps = [
    {lip: 640, foot: 660, x: 694, w: 30},
    {lip: 681, foot: 712, x: 721, w: 45},
    {lip: 742, foot: 784, x: 678, w: 72},
];
// The course of the water: height, middle and half width.
const course = [[614, 698, 62], [636, 696, 33], [660, 694, 32], [669, 706, 48], [681, 721, 46], [712, 721, 48],
    [727, 702, 77], [742, 678, 74], [784, 678, 78], [803, 696, 122], [850, 712, 178]];

// The tall painting shows only the middle of the bank. The wide one has room for a broader fall.
export function brookCourse(tall) {
    const broad = tall ? 1 : 1.45;
    return {
        area: tall ? {x: 440, y: 606, w: 520, h: 226} : {x: 370, y: 606, w: 660, h: 226},
        steps: steps.map(step => ({...step, w: step.w * broad})),
        course: course.map(([y, x, w]) => [y, x, w * broad]),
    };
}

const generator = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t;
const depth = y => (y - 560) / 200;

function rock(c, random, x, y, w, h, {moss = 0, wet = 0} = {}) {
    // A faceted stone: silhouette, lit top, shaded face, then brushwork.
    const n = 9, top = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n, arch = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** .8;
        top.push([x - w + 2 * w * t + (random() - .5) * w * .12, y - h * arch * (.88 + .16 * random())]);
    }
    const shape = () => { c.beginPath(); c.moveTo(x - w, y + h * .12); for (const q of top) c.lineTo(...q); c.lineTo(x + w, y + h * .12); c.quadraticCurveTo(x, y + h * .36, x - w, y + h * .12); c.closePath(); };
    c.fillStyle = '#35574f50';
    c.beginPath();
    c.ellipse(x + w * .06, y + h * .2, w * 1.12, h * .26, 0, 0, 7);
    c.fill();
    const g = c.createLinearGradient(x - w * .3, y - h, x + w * .2, y + h * .3);
    const [a, b, d] = wet ? ['#83897c', '#5f7069', '#43594f'] : ['#a8a693', '#858878', '#5d6e62'];
    g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, d);
    c.fillStyle = g; shape(); c.fill();
    c.save(); shape(); c.clip();
    // Facets.
    const ridge = top.map(([px, py], i) => [px + (random() - .5) * w * .1, py + h * (.26 + .2 * random())]);
    c.fillStyle = wet ? '#9ba39466' : '#c9c4ac77';
    c.beginPath(); top.forEach(q => c.lineTo(...q)); ridge.slice().reverse().forEach(q => c.lineTo(...q)); c.closePath(); c.fill();
    c.fillStyle = '#3c524930';
    c.beginPath();
    c.moveTo(x + w * (.1 + .3 * random()), y - h * .6);
    c.lineTo(x + w * 1.1, y - h * .5);
    c.lineTo(x + w * 1.1, y + h);
    c.lineTo(x + w * (random() * .3 - .1), y + h);
    c.closePath();
    c.fill();
    for (let i = 0; i < 12 + w; i++) {
        const px = x - w + 2 * w * random(), py = y - h * random(), l = w * (.08 + .16 * random());
        c.strokeStyle = random() < .5 ? '#dcd8bf30' : '#33493f30'; c.lineWidth = .4 + w * .018;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + l, py + l * (random() * .5 - .1)); c.stroke();
    }
    if (moss) for (let i = 0; i < 30 * moss; i++) {
        const q = top[1 + Math.floor(random() * (n - 1))], r = w * (.05 + .1 * random());
        c.fillStyle = ['#6f8f62bb', '#809c6abb', '#5b7d58bb'][Math.floor(random() * 3)];
        c.beginPath(); c.ellipse(q[0] + (random() - .5) * w * .25, q[1] + h * .24 * random() ** 1.6, r, r * .6, 0, 0, 7); c.fill();
    }
    c.restore();
}
function blade(c, x, y, h, lean, tone, w) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x + lean * .25, y - h * .6, x + lean, y - h);
    c.quadraticCurveTo(x + lean * .25 + w * 1.6, y - h * .5, x + w, y);
    c.fill();
}
function tuft(c, random, x, y, size) {
    const n = 6 + Math.floor(random() * 5);
    for (let i = 0; i < n; i++) blade(c, x + (random() - .5) * size * .4, y, size * (.55 + .5 * random()), (i / (n - 1) - .5) * size * 1.1 + (random() - .5) * size * .2, ['#587f63', '#6c9170', '#87a47c', '#4a7059'][Math.floor(random() * 4)], size * .035);
}
function fern(c, random, x, y, size, turn) {
    for (let f = 0; f < 6; f++) {
        const angle = -Math.PI / 2 + (f / 5 - .5) * 2 + turn, long = size * (.75 + .35 * random());
        for (let i = 1; i <= 11; i++) {
            const t = i / 11, bend = (angle + Math.PI / 2) * .55 * t, px = x + Math.cos(angle + bend) * long * t, py = y + Math.sin(angle + bend) * long * t * .92, leaf = size * .2 * Math.sin(Math.PI * Math.min(1, t * .9 + .1));
            c.strokeStyle = f % 2 ? '#5b8463' : '#76996f'; c.lineWidth = size * .05; c.lineCap = 'round';
            for (const s of [-1, 1]) { const q = angle + bend + s * 1.05; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(q) * leaf, py + Math.sin(q) * leaf); c.stroke(); }
        }
    }
}

// Paints the banks for one view of them: `under` lies beneath the water and `over` above it.
export function paintBrookBanks(tall, frame, width, height) {
    const {steps, course} = brookCourse(tall);
    function bed(y) {
        let i = 0;
        while (i < course.length - 2 && y > course[i + 1][0]) i++;
        const [a, b] = [course[i], course[i + 1]];
        const t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), k = t * t * (3 - 2 * t);
        return {x: mix(a[1], b[1], k), w: mix(a[2], b[2], k)};
    }
    const [g, o] = [0, 1].map(() => {
        const canvas = Object.assign(document.createElement('canvas'), {width, height});
        const c = canvas.getContext('2d');
        c.setTransform(width / frame.w, 0, 0, height / frame.h, -frame.x * width / frame.w, -frame.y * height / frame.h);
        c.lineJoin = 'round';
        return c;
    });
    const random = generator(90210);
    // The meadow steps down with the water: each ledge throws a soft shade that fades into the grass.
    for (const s of steps) for (const side of [-1, 1]) {
        const k = depth(s.lip), b = bed(s.lip), far = 105 * k + 40;
        for (let i = 0; i < 90; i++) {
            const t = random() ** .8, x = b.x + side * (b.w + far * t), fade = (1 - t) ** 1.5, d = random();
            g.fillStyle = `rgba(66,94,75,${.13 * fade * (1 - d)})`;
            g.beginPath(); g.ellipse(x, s.lip + 4 * k + d * (s.foot - s.lip) * (.9 - .5 * t), (9 + 14 * random()) * k, (2.2 + 2.6 * random()) * k, 0, 0, 7); g.fill();
        }
        for (let i = 0; i < 46; i++) {
            const t = random(), x = b.x + side * (b.w + far * t);
            g.fillStyle = `rgba(182,195,150,${.10 * (1 - t) ** 1.4})`;
            g.beginPath(); g.ellipse(x, s.lip + (random() - .3) * 3 * k, (6 + 9 * random()) * k, (.8 + .7 * random()) * k, 0, 0, 7); g.fill();
        }
    }
    // Damp ground under the edges of the water.
    for (let y = 640; y < 834; y += 1.5) {
        const b = bed(y), k = depth(y), alpha = Math.min(1, (y - 640) / 14);
        for (const side of [-1, 1]) { g.fillStyle = `rgba(74,104,86,${.17 * alpha})`; g.beginPath(); g.ellipse(b.x + side * b.w, y, 9 * k + 4 * random(), 3 * k, 0, 0, 7); g.fill(); }
    }
    const stones = [];
    const add = (x, y, w, h, look) => stones.push({x, y, w, h, look});
    for (const [i, s] of steps.entries()) {
        const k = depth(s.lip), high = s.foot - s.lip, b = bed(s.foot);
        for (const side of [-1, 1]) {
            // Shoulders that hold each fall, and smaller stones at their feet.
            add(b.x + side * (b.w + 5 * k), s.foot + 1 * k, 19 * k + 3, high * .80 + 2 * k, {moss: 1.6});
            add(b.x + side * (b.w + 30 * k), s.foot - 1 * k, 17 * k, high * .42 + 3 * k, {moss: 1.2});
            add(b.x + side * (b.w - 5 * k), s.foot + 5 * k, 12 * k, 7 * k, {wet: 1});
            add(b.x + side * (b.w + 13 * k), s.foot + 8 * k, 8 * k, 6 * k, {});
        }
        // Stones in the lip part the curtain.
        const parting = tall ? [[[-.28, 1]], [[-.42, .9], [.36, 1.15]], [[-.55, .95], [-.06, .75], [.46, 1.2]]]
            : [[[-.45, .9], [.3, 1.1]], [[-.6, .9], [-.12, 1.2], [.42, .95]], [[-.68, .9], [-.36, 1.25], [.06, .8], [.52, 1.2]]];
        for (const [u, size] of parting[i]) add(s.x + u * s.w, s.lip + high * .24, 11 * k * size, (5 * k + high * .12) * size, {wet: 1, moss: .35});
        for (const u of [[.45], [-.62, .2], [-.3, .72]][i]) add(b.x + u * b.w, s.foot + 7 * k, 9 * k, 5 * k, {wet: 1});
    }
    for (const [y, u, r] of [[671, -1.05, 7], [674, 1.08, 6], [729, -1.02, 11], [733, 1.06, 12], [726, .5, 6], [802, -1.0, 19], [798, 1.02, 17], [806, -.4, 9], [824, .42, 12]]) { const b = bed(y); add(b.x + u * b.w, y, r * 1.15, r * .8, {moss: .5, wet: Math.abs(u) < .9}); }
    const plants = [];
    for (let i = 0; i < 74; i++) {
        const y = 650 + 176 * random(), b = bed(y), side = random() < .5 ? -1 : 1, k = depth(y);
        const x = b.x + side * (b.w + (10 + 34 * random() ** 1.5) * k), size = (9 + 9 * random()) * k;
        plants.push({y: y + 1, draw: () => tuft(o, random, x, y, size)});
    }
    for (const [y, side, d, size] of [[668, -1, 19, 15], [664, 1, 20, 13], [718, 1, 30, 23], [716, -1, 27, 20], [750, -1, 22, 21], [793, 1, 34, 34], [790, -1, 38, 31]]) {
        const b = bed(y);
        plants.push({y, draw: () => fern(o, random, b.x + side * (b.w + d * depth(y)), y, size, side * .25)});
    }
    for (const item of [...stones.map(s => ({y: s.y, draw: () => rock(o, random, s.x, s.y, s.w, s.h, s.look)})), ...plants].sort((a, b) => a.y - b.y)) item.draw();
    return {under: g.canvas, over: o.canvas};
}
