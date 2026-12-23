import {H, W, waterlines, sunColumn} from './artwork.js';

// How the painting sits on the screen while the gaze moves between the water at the
// player's feet (0) and the whole landscape (1). At 1 it is the exact cover fit of the
// picture, so the exploration camera can take over from the same frame.
const images = {wide: [1680, 984], tall: [640, 1160]};
// Where the far shore rests while playing, as a share of the screen height.
const shore = {portrait: .27, landscape: .40};
export const FOCAL = .82;
export const EYE = [0, 3, 1.2];

function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * t * (10 + t * (6 * t - 15));
}
const mix = (a, b, t) => a + (b - a) * t;

export function framing({width, height, tall, waterline, gaze = 1}) {
    const [w, h] = images[tall ? 'tall' : 'wide'];
    const cover = Math.max(width / w, height / h);
    const open = height / 2 + (waterline / H - .5) * h * cover;
    const lift = ease(gaze);
    // Step back a little where the cover fit leaves the painting wider than the screen.
    const rest = Math.min(open, height * (height > width ? shore.portrait : shore.landscape));
    const near = Math.max(.84, width / (w * cover), rest * H / (waterline * cover * h));
    const zoom = mix(near, 1, lift);
    const line = mix(rest, open, lift);
    const scale = cover * zoom * h / H;
    return {
        lift, line, scale,
        x: (width - W * scale) / 2,
        y: line - waterline * scale,
        // The painting in fractions of the screen height, for the water shader.
        across: height / (w * cover * zoom),
        down: height / (h * cover * zoom),
        horizon: .5 - line / height,
    };
}

// How much of the painting the prepared image shows from side to side.
export const imageSpan = tall => tall ? images.tall[0] * H / images.tall[1] : W;

// The sun's place across the prepared image, from 0 to 1.
export function sunAcross(key, tall) {
    const [w, h] = images[tall ? 'tall' : 'wide'];
    const scale = Math.max(w / W, h / H);
    return .5 + (sunColumn(key, w / scale) - W / 2) * scale / w;
}

export const waterlineOf = key => waterlines[key];

// The point under a place on the screen, at a level above the water, or null in the sky.
export function groundAt(x, y, {width, height, horizon}, level = 0) {
    const across = (x - width / 2) / height;
    const up = .5 - y / height;
    const pitch = -Math.atan(horizon / FOCAL);
    const c = Math.cos(pitch), s = Math.sin(pitch);
    const fall = c * up + s * FOCAL;
    if (fall > -.004) return null;
    const reach = (EYE[1] - level) / -fall;
    return {x: EYE[0] + across * reach, z: EYE[2] + (s * up - c * FOCAL) * reach};
}

// Where a point above the water appears on the screen, and how many pixels one unit takes there.
export function screenAt(x, level, z, {width, height, horizon}) {
    const pitch = -Math.atan(horizon / FOCAL);
    const c = Math.cos(pitch), s = Math.sin(pitch);
    const dx = x - EYE[0], dy = level - EYE[1], dz = z - EYE[2];
    const unit = FOCAL * height / (s * dy - c * dz);
    return {x: width / 2 + dx * unit, y: height / 2 - (c * dy + s * dz) * unit, unit};
}
