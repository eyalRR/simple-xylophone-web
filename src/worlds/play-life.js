import {carp, lilies} from './valley-life.js';
import {groundAt, screenAt} from './framing.js';

// Where curious mode's creatures keep company with the bars while playing: beside the path on
// an upright phone, and at the sides of the instrument on a wide screen. A named creature is
// the same one that lives in the landscape, and swims or flies out to its place there as the
// gaze lifts. The extra ones stay with the water at the player's feet.
const fish = (phase, color, size) => (ctx, t) => carp(ctx, t, phase, color, size);
const PLAY = {
    bamboo: {
        rest: {lilies: [[1.02, -3], [.07, .3]], shoal: [[1.5, -5.6], [.94, .24]], swifts: 'sky'},
        extra: [[fish(.4, '#b5703fb0', 1.4), [-1.02, -2.5], [.05, .64]]],
    },
    alpine: {
        rest: {shoal: [[1.22, -4.2], [.07, .3]], swifts: 'sky'},
        extra: [[fish(1, '#51738ab0', 1.3), [-1.02, -2.5], [.955, .6]]],
    },
    sunset: {
        rest: {shoal: [[1.02, -3.2], [.07, .3]], swifts: 'sky'},
        extra: [[fish(2, '#8a5a4ab0', 1.3), [-1.02, -2.5], [.955, .6]]],
    },
    sakura: {
        rest: {lilies: [[1.02, -3], [.07, .3]]},
        extra: [[lilies, [1.85, -6.6], [.94, .24]], [fish(.4, '#c0745cb0', 1.4), [-1.02, -2.5], [.05, .64]]],
    },
};
// The highest bar has a visitor where an egret already fishes from the bank.
export const perched = key => key === 'bamboo' || key === 'alpine';

// Beside the path a place is measured on the water itself. On a wide screen it is a share of
// the width, and of the way from the horizon to the bottom, so it stays clear of the frame.
function onWater([upright, wide], view) {
    const {width, height, horizon} = view;
    if (height > width) {
        const [x, z] = upright;
        // Keep the same share of the width on every screen.
        const spot = screenAt(x * width / height / .462, 0, z, view);
        return {x: spot.x, y: spot.y, scale: spot.unit / 105 * (z > -2.6 ? .7 : 1)};
    }
    const line = height * (.5 - horizon);
    const x = wide[0] * width, y = line + wide[1] * (height - line);
    const ground = groundAt(x, y, view);
    return {x, y, scale: screenAt(ground.x, 0, ground.z, view).unit / 105 * 1.8};
}

// A named creature's place on the screen while playing, or null if it waits for the landscape.
export function restingPlace(key, name, view) {
    const spot = PLAY[key].rest[name];
    if (!spot) return null;
    if (spot !== 'sky') return onWater(spot, view);
    const line = view.height * (.5 - view.horizon);
    const top = Math.min(view.sky ?? 0, line - 50);
    return {x: view.width * .26, y: Math.max(20, top + (line - top) * .5), scale: 1.1};
}

export const extraPlaces = (key, view) =>
    PLAY[key].extra.map(([draw, ...spot]) => ({draw, ...onWater(spot, view)}));

export function paintExtras(ctx, key, view, time, insectTime, alpha) {
    for (const {draw, x, y, scale} of extraPlaces(key, view)) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = .78 * alpha;
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        draw(ctx, time, insectTime);
        ctx.restore();
    }
}
