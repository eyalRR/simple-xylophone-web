// Deterministic stock. Relabelling a bar must never change its grain or hardware.
export function variation(index, salt = 0) {
    let n = Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function generator(seed) {
    let state = seed + 314159;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

function surface(width, height) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c.getContext('2d');
}

function texture(THREE, ctx) {
    const map = new THREE.CanvasTexture(ctx.canvas);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    return map;
}

// Draw in board coordinates, with fibres running along the long axis.
function grain(ctx, width, length, seed, stain) {
    const rand = generator(seed * 109 + 47);
    ctx.fillStyle = stain;
    ctx.fillRect(0, 0, width, length);
    const tilt = (rand() - .5) * width * .13;
    const wave = .022 + rand() * .067;
    const knotX = rand() * width;
    const knotY = (.12 + .72 * rand()) * length;
    const phase = rand() * 6.28;
    function fibre(x, y) {
        const t = y / length;
        const dx = (x - knotX) / width;
        const dy = (y - knotY) / length;
        return x + tilt * t + width * wave * Math.sin(t * 6 + phase + x / width * 2.3) +
            dx * width * 1.08 * Math.exp(-33 * dx * dx - 53 * dy * dy);
    }
    for (let x = -width * .2; x < width * 1.2; x += .35 + rand() * 1.3) {
        const band = Math.sin(x * .15 + Math.sin(x * .047) * 2 + phase);
        ctx.strokeStyle = rand() > .51 + band * .23 ? '#48200f' : '#ffdfa0';
        ctx.globalAlpha = .015 + rand() * .105;
        ctx.lineWidth = .55 + rand() ** 4 * 6;
        ctx.beginPath();
        for (let step = 0; step <= 32; step++) {
            const y = length * step / 32;
            ctx.lineTo(fibre(x, y) + rand() * .8, y);
        }
        ctx.stroke();
    }
    for (let i = 0; i < width * 4; i++) {
        const x = rand() * width, y = rand() * length;
        ctx.fillStyle = rand() > .27 ? '#351b10' : '#ffedc6';
        ctx.globalAlpha = rand() * .22;
        ctx.fillRect(fibre(x, y), y, .5 + rand(), 1 + rand() ** 4 * 19);
    }
    // Occasional dark eyes where the grain changes direction.
    if (seed % 4 === 2) {
        ctx.globalAlpha = .28;
        const x = fibre(knotX, knotY);
        for (let ring = 1; ring <= 5; ring++) {
            ctx.beginPath();
            ctx.ellipse(x, knotY, ring * 2.1, ring * 6.5, tilt / -length, 0, Math.PI * 2);
            ctx.lineWidth = ring === 1 ? 3 : 1;
            ctx.strokeStyle = '#53230f';
            ctx.stroke();
        }
    }
    ctx.globalAlpha = 1;
}

export function woodMap(THREE, seed) {
    const ctx = surface(1024, 256);
    ctx.translate(1024, 0);
    ctx.rotate(Math.PI / 2);
    grain(ctx, 256, 1024, seed, '#874f2e');
    return texture(THREE, ctx);
}

const stains = ['#c26c49', '#d48a49', '#dbab54', '#acb260', '#71a183', '#609a9b', '#7394b4'];

function brushedMetal(ctx, note) {
    const rand = generator(note.index + 633);
    const sheen = ctx.createLinearGradient(10, 0, 236, 512);
    const colors = note.isSharp ? ['#323641', '#151d29', '#47505e', '#232735'] :
        ['#c0c4c7', '#979eaa', '#f4f2e8', '#a7aaad'];
    colors.forEach((color, i) => sheen.addColorStop(i / 3, color));
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 1050; i++) {
        ctx.fillStyle = rand() > .5 ? '#fff' : '#242933';
        ctx.globalAlpha = rand() * .12;
        ctx.fillRect(rand() * 100 - 50, rand() * 512, 70 + rand() * 250, .8);
    }
    ctx.globalAlpha = 1;
}

// Only the instrument on screen keeps its surfaces (25 canvases, about 13MB).
// Switching instruments releases the other set instead of holding both for the life of the page.
const baseSurfaceCache = new Map();
let cachedInstrument = null;

function paintBase(ctx, note, instrument) {
    const metal = instrument === 'metallophone';
    if (metal) brushedMetal(ctx, note);
    else grain(ctx, 256, 512, note.index, note.isSharp ? '#241512' : stains[note.posIndex % 7]);

    // Darken the end grain and burnish the two long edges where hands touch the bar.
    const end = ctx.createLinearGradient(0, 0, 0, 512);
    end.addColorStop(0, '#1a0f0855');
    end.addColorStop(.15, '#24140808');
    end.addColorStop(.65, '#fff7d413');
    end.addColorStop(.95, '#53331612');
    end.addColorStop(1, '#26160752');
    ctx.fillStyle = end;
    ctx.fillRect(0, 0, 256, 512);
    const wear = ctx.createLinearGradient(0, 0, 256, 0);
    wear.addColorStop(0, '#fff4ba50');
    wear.addColorStop(.09, '#ffedc200');
    wear.addColorStop(.89, '#40180500');
    wear.addColorStop(1, '#3012044a');
    ctx.fillStyle = wear;
    ctx.fillRect(0, 0, 256, 512);

    // Recesses around the pin seats, independent of the moving cast shadow.
    for (const y of [.19, .81]) {
        ctx.save();
        ctx.translate(128, y * 512);
        ctx.scale(1, note.isSharp ? .68 : .5);
        const recess = ctx.createRadialGradient(0, 0, 14, 0, 0, 46);
        recess.addColorStop(0, '#160d09df');
        recess.addColorStop(.42, '#20110968');
        recess.addColorStop(1, '#30150900');
        ctx.fillStyle = recess;
        ctx.fillRect(-46, -46, 92, 92);
        ctx.restore();
    }

}

// Copying a cached surface forces it to rasterize at once, which made the first
// build slower. So the first build paints directly, and the cache fills while idle.
const idle = globalThis.requestIdleCallback ?? (callback => setTimeout(callback, 200));
function cacheWhenIdle(note, instrument) {
    idle(() => {
        if (cachedInstrument !== instrument || baseSurfaceCache.has(note.index)) return;
        const ctx = surface(256, 512);
        paintBase(ctx, note, instrument);
        baseSurfaceCache.set(note.index, ctx.canvas);
    });
}

function drawBase(ctx, note, instrument) {
    if (cachedInstrument !== instrument) {
        baseSurfaceCache.clear();
        cachedInstrument = instrument;
    }
    const cached = baseSurfaceCache.get(note.index);
    if (cached) return ctx.drawImage(cached, 0, 0);
    paintBase(ctx, note, instrument);
    cacheWhenIdle(note, instrument);
}

// A turned bar lies across the screen, so its label turns to stay upright and grows
// against the foreshortening.
export function barMap(THREE, note, instrument, labelMode, turned = false) {
    const ctx = surface(256, 512);
    const metal = instrument === 'metallophone';
    drawBase(ctx, note, instrument);
    // The engraving scatters the key light even on polished aluminium.
    const finish = surface(128, 256);
    finish.scale(.5, .5);
    const gloss = (metal ? 88 : 145) + Math.round(variation(note.index, 8) * 12);
    finish.fillStyle = 'rgb(' + [gloss, gloss, gloss].join(',') + ')';
    finish.fillRect(0, 0, 256, 512);
    finish.textAlign = 'center';
    finish.textBaseline = 'middle';
    finish.fillStyle = '#fff';
    finish.strokeStyle = '#fff';
    finish.lineWidth = 7;
    if (labelMode !== 'off' && turned) {
        const pitch = note.id.replace('#', '♯');
        const he = labelMode === 'he';
        const paired = he && !note.isSharp;
        for (const c of [ctx, finish]) {
            c.save();
            c.translate(128, 256);
            c.rotate(Math.PI / 2);
            c.scale(1, note.isSharp ? 1.2 : 1.95);
            c.textAlign = 'center';
            c.textBaseline = 'middle';
        }
        function write(text, x, size) {
            ctx.font = finish.font = 'bold ' + size + 'px Arial';
            ctx.fillStyle = note.isSharp ? '#fff5da' : '#201914';
            ctx.fillText(text, x, 3, 290);
            finish.fillText(text, x, 3, 290);
        }
        write(he ? note.he.replace('#', '♯') : pitch, paired ? 34 : 0, note.isSharp ? 112 : 76);
        if (paired) write(pitch, -62, 42);
        ctx.restore();
        finish.restore();
    } else if (labelMode !== 'off') {
        const pitch = note.id.replace('#', '♯');
        const label = labelMode === 'he' ? note.he.replace('#', '♯') : pitch;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = note.isSharp ? 'bold 81px Arial' : 'bold 103px Arial';
        finish.font = ctx.font;
        const y = labelMode === 'he' ? 238 : 256;
        finish.fillText(label, 128, y, 212);
        finish.strokeText(label, 128, y, 212);
        ctx.fillStyle = note.isSharp ? '#100904' : '#fff9e478';
        ctx.fillText(label, 128, y + 3, 212);
        ctx.fillStyle = note.isSharp ? '#fff5da' : '#201914';
        ctx.fillText(label, 128, y, 212);
        if (labelMode === 'he') {
            ctx.font = 'bold 49px Arial';
            ctx.fillText(pitch, 128, 327, 192);
            finish.font = ctx.font;
            finish.fillText(pitch, 128, 327, 192);
            finish.strokeText(pitch, 128, 327, 192);
        }
    }
    return {map: texture(THREE, ctx), roughnessMap: new THREE.CanvasTexture(finish.canvas)};
}

// Keep the broad playing surface flat. Give the plan corners and the edge
// separate radii so the ends can be rounded without making the bar look inflated.
export function shapedBlock(THREE, width, height, depth, radius, bevel = radius) {
    const segments = radius >= .12 ? 7 : 5;
    const geometry = new THREE.BoxGeometry(width, height, depth, segments, 3, segments);
    const {position, normal, uv} = geometry.attributes;
    const rx = Math.min(radius, width * .48, depth * .48);
    const ry = Math.min(bevel, height * .48);
    const hx = width / 2, hy = height / 2, hz = depth / 2;
    const v = new THREE.Vector3();
    function step(value, half, count) {
        const segment = Math.round((value / half + 1) * count / 2);
        const edge = (count - 1) / 2;
        return (segment < edge ? segment - edge : Math.max(0, segment - edge - 1)) / edge;
    }
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        v.set(step(x, hx, segments), step(y, hy, 3), step(z, hz, segments)).normalize();
        const px = Math.sign(x) * (hx - rx) + rx * v.x;
        const py = Math.sign(y) * (hy - ry) + ry * v.y;
        const pz = Math.sign(z) * (hz - rx) + rx * v.z;
        if (normal.getY(i)) uv.setXY(i, px / width + .5, .5 - pz / depth);
        else if (normal.getZ(i)) uv.setXY(i, px / width + .5, py / height + .5);
        else uv.setXY(i, pz / depth + .5, py / height + .5);
        position.setXYZ(i, px, py, pz);
        v.set(v.x / rx, v.y / ry, v.z / rx).normalize();
        normal.setXYZ(i, v.x, v.y, v.z);
    }
    return geometry;
}
