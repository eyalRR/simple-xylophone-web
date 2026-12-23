// The height of the open water: one function of place and time. The shaders draw it and the bars
// of the path float on it, so everything about its shape is written here once.
import {EYE} from './framing.js';

// The slow swell: height, direction and pace of each wave.
export const SWELL = [
    [.0120, .9, 1.7, .52],
    [.0085, -1.8, 2.3, .79],
    [.0050, 3.9, 3.1, -1.05],
    [.0032, -5.2, 6.7, 1.57],
    [.0018, 9.1, 11.3, -2.09],
];
// Under a floating path one long wave runs away from the player. It widens with distance and
// rises with it, or perspective would hide it on the far half.
export const LONG = {height: .010, rise: .9, turns: 4.6, seconds: 7};
const NEAR = 4.5;    // how far the nearest bar lies from the eye
// A struck note's ring on the water, and the furthest it moves a plank.
const RING = {height: .058, wave: 6.2, speed: 2.3, most: .012};

const float = value => value.toFixed(4);
export const swellSource = SWELL.map(([height, x, z, pace]) =>
    `${float(height)} * sin(dot(p, vec2(${float(x)}, ${float(z)})) + ${float(pace)} * time)`).join('\n            + ');
// `much` is the size of the swell, and of the long wave.
export const openWaterSource = `
float openWater(vec2 p, vec2 much, float time) {
    float h = much.x * (${swellSource});
    if (much.y > 0.) {
        float d = length(vec3(p.x, ${float(EYE[1])}, p.y - ${float(EYE[2])})) / ${float(NEAR)};
        h += much.y * ${float(LONG.height)} * pow(d, ${float(LONG.rise)}) * exp(-max(d - 9., 0.) * .25)
            * sin(${float(LONG.turns)} * log(d) - ${float(2 * Math.PI / LONG.seconds)} * time);
    }
    return h;
}`;

function longAt(x, z, time) {
    const d = Math.hypot(x, EYE[1], z - EYE[2]) / NEAR;
    return LONG.height * d ** LONG.rise * Math.exp(-Math.max(d - 9, 0) * .25) *
        Math.sin(LONG.turns * Math.log(d) - 2 * Math.PI / LONG.seconds * time);
}

export function openWater(x, z, [swell, long], time) {
    let h = 0;
    for (const [height, wx, wz, pace] of SWELL) h += height * Math.sin(x * wx + z * wz + pace * time);
    return swell * h + (long ? long * longAt(x, z, time) : 0);
}

// The rings of the strikes, as the shader draws them. `strikes` holds x, z, start and wave number.
export function ringsAt(x, z, time, strikes) {
    let h = 0;
    const smooth = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
    for (const [sx, sz, start, wave] of strikes) {
        const age = time - start, r = Math.hypot(x - sx, z - sz), behind = RING.speed * age - r;
        if (age < 0 || age > 9 || behind < -.3) continue;
        h += RING.height * Math.cos(RING.wave * wave * behind) * smooth((behind + .3) / .55) *
            Math.exp(-behind * 1.05 - age * .36) / Math.sqrt(.6 + r * .55);
    }
    return h;
}

// What a floating plank feels of the water: the mean height under it, and the slopes along its
// length (tilt) and away from the player (pitch) that fit best. Short waves cancel themselves out.
const LENGTHWISE = [-.4, -.2, 0, .2, .4], ACROSS = [-1 / 3, 0, 1 / 3];
export function waterUnder({x, z, along, length, width}, much, time, strikes = []) {
    let heave = 0, tilt = 0, pitch = 0;
    const mean = k => Math.abs(k) < 1e-4 ? 1 : Math.sin(k) / k;
    const lean = k => Math.abs(k) < 1e-2 ? k : 3 * (Math.sin(k) - k * Math.cos(k)) / (k * k);
    for (const [height, wx, wz, pace] of SWELL) {
        const phase = x * wx + z * wz + pace * time;
        const k = (wx * along.x + wz * along.z) * length / 2, q = (wx * along.z - wz * along.x) * width / 2;
        heave += height * Math.sin(phase) * mean(k) * mean(q);
        tilt += height * Math.cos(phase) * lean(k) * mean(q) / (length / 2);
        pitch += height * Math.cos(phase) * mean(k) * lean(q) / (width / 2);
    }
    [heave, tilt, pitch] = [heave, tilt, pitch].map(value => value * much[0]);
    // The rings that started under this plank come from the plank itself.
    const near = strikes.filter(([sx, sz]) => {
        const dx = sx - x, dz = sz - z;
        return Math.abs(dx * along.x + dz * along.z) > length / 2 || Math.abs(dx * along.z - dz * along.x) > width / 2;
    });
    if (!much[1] && !near.length) return {heave, tilt, pitch};
    let level = 0, a = 0, b = 0, rings = 0, ringTilt = 0, ringPitch = 0;
    for (const u of LENGTHWISE) for (const v of ACROSS) {
        const px = x + u * length * along.x + v * width * along.z, pz = z + u * length * along.z - v * width * along.x;
        if (much[1]) {
            const h = much[1] * longAt(px, pz, time) / 15;
            level += h;
            a += h * u;
            b += h * v;
        }
        if (near.length) {
            const h = ringsAt(px, pz, time, near) / 15;
            rings += h;
            ringTilt += h * u;
            ringPitch += h * v;
        }
    }
    // Many notes at once do not shake the bridge.
    const held = rings ? RING.most * Math.tanh(rings / RING.most) / rings : 1;
    return {
        heave: heave + level + rings * held,
        tilt: tilt + (a + ringTilt * held) / .08 / length,
        pitch: pitch + (b + ringPitch * held) / (2 / 27) / width,
    };
}
