import {NOTES} from './notes.js';
import {EYE, groundAt, screenAt} from '../worlds/framing.js';

// On an upright phone the bars become a path over the water, from the player's feet towards
// the light. It is the same instrument turned a quarter: low notes near, high notes far, and
// the accidentals on the left. Each bar is designed on the screen and then laid on the water.
const mix = (a, b, t) => a + (b - a) * t;
export const LEVEL = .10;
const REACH = 13;

// Keeps the nearest bars inside the screen, down to the water their sides stand in.
export function layPath(view, {top = .335, floor = .985} = {}) {
    let bottom = floor - .05, bars;
    for (let i = 0; i < 4; i++) {
        bars = arrange(view, top, bottom);
        const lowest = Math.max(...bars.flatMap(bar => corners(bar, view, 0)).map(corner => corner.y));
        bottom += floor - lowest / view.height;
    }
    return bars;
}

export function corners(bar, view, level = LEVEL) {
    const {along: {x, z}, length, width} = bar;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => screenAt(
        bar.x + (x * a * length - z * b * width) / 2, level,
        bar.z + (z * a * length + x * b * width) / 2, view));
}

// The slope on the screen of a bar that lies square to the player's line of sight.
function facing(x, y, view) {
    const point = groundAt(x, y, view, LEVEL), dx = point.x - EYE[0], dz = point.z - EYE[2];
    const a = screenAt(point.x + dz * .01, LEVEL, point.z - dx * .01, view);
    const b = screenAt(point.x - dz * .01, LEVEL, point.z + dx * .01, view);
    return Math.atan((b.y - a.y) / (b.x - a.x));
}

function arrange(view, top, bottom) {
    const {width, height} = view;
    const spine = position => {
        const t = position / 14;
        return {
            x: width * (.63 - .12 * Math.sin(t * 4.6 - .35) - .24 * t),
            y: height * mix(bottom, top, 1.22 * t - .22 * t * t),
        };
    };
    return NOTES.map(note => {
        const t = note.posIndex / 14;
        const before = spine(note.posIndex - .5), after = spine(note.posIndex + .5);
        // Near bars turn with the path. Far ones face the player, or the low view would skew them.
        const heading = Math.atan2(after.x - before.x, before.y - after.y);
        const turn = Math.max(-.26, Math.min(.26, heading * .55)) * Math.max(0, 1 - 1.6 * t);
        const natural = width * mix(.40, .19, t);
        let {x, y} = spine(note.posIndex);
        let slant = turn + facing(x, y, view);
        // The room between two neighbours, measured across the bar.
        const step = Math.hypot(after.x - before.x, after.y - before.y) * Math.cos(heading - slant);
        let length = natural, thickness = step * .82;
        if (note.isSharp) {
            length = natural * .54;
            thickness = step * .78;
            const aside = natural / 2 + length / 2 + width * mix(.022, .034, t);
            x -= Math.cos(slant) * aside;
            y -= Math.sin(slant) * aside;
            slant = mix(slant, turn + facing(x, y, view), Math.min(1, 1.6 * t));
        }
        const c = Math.cos(slant), s = Math.sin(slant);
        const at = (along, across) => groundAt(x + c * along + s * across, y + s * along - c * across, view, LEVEL);
        const left = at(-length / 2, 0), right = at(length / 2, 0);
        const far = at(0, thickness / 2), near = at(0, -thickness / 2);
        const dx = right.x - left.x, dz = right.z - left.z, long = Math.hypot(dx, dz);
        return {
            note, x: (left.x + right.x) / 2, z: (left.z + right.z) / 2,
            along: {x: dx / long, z: dz / long},
            length: long,
            width: Math.abs((far.x - near.x) * dz - (far.z - near.z) * dx) / long,
        };
    });
}

// The bar under a finger. Far bars are small, so the reach around them is measured in pixels.
export function pickPath(bars, x, y, view) {
    const point = groundAt(x, y, view, LEVEL);
    if (!point) return -1;
    let nearest = -1, best = REACH;
    bars.forEach((bar, index) => {
        const {unit} = screenAt(bar.x, LEVEL, bar.z, view);
        const dx = point.x - bar.x, dz = point.z - bar.z;
        const along = Math.abs(dx * bar.along.x + dz * bar.along.z) - bar.length / 2;
        const across = Math.abs(dz * bar.along.x - dx * bar.along.z) - bar.width / 2;
        // Depth is foreshortened on the screen.
        const edge = screenAt(bar.x, LEVEL, bar.z - .5, view).y - screenAt(bar.x, LEVEL, bar.z + .5, view).y;
        const distance = Math.max(along * unit, across * Math.abs(edge));
        if (distance < best) [nearest, best] = [index, distance];
    });
    return nearest;
}
