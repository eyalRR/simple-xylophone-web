// One reversible timeline. Every pose is derived from time, including after a resize.
export const OPEN_SECONDS = 4.2;
export const CLOSE_SECONDS = 3;

export function ease(time, start, end) {
    const x = Math.max(0, Math.min(1, (time - start) / (end - start)));
    return x * x * (3 - 2 * x);
}

export function barPose(note, t) {
    const delay = Math.abs(note.posIndex - 6.5) * .039;
    const release = ease(t, .56 + delay, .98 + delay);
    const sharp = note.isSharp;
    const turn = sharp ? 1.17 : 1.69;
    const lift = sharp ? ease(t, .88, 1.16) : ease(t, 1.37, 1.68);
    const roll = ease(t, turn + delay, turn + delay + .52);
    const highlight = [0, 4, 2].includes(note.posIndex)
        ? ease(t, .08, .34) * (1 - ease(t, .48, .89)) : 0;
    return {release, lift, roll, highlight};
}

export function casingPose(t) {
    return {
        gather: ease(t, 2.5, 3.43),
        retract: ease(t, 2.38, 3.18),
        separate: ease(t, 2.28, 3.26),
        travel: ease(t, 3.45, OPEN_SECONDS),
    };
}

// Each half is centred on its natural bars. No accidental crosses the B4/C5 seam.
export const halves = [
    {side: -1, center: -4.12, width: 7.21},
    {side: 1, center: 3.605, width: 8.24},
];

export function carriage(half, pose, portrait, extent) {
    const {side, center} = half;
    const {gather, separate, travel} = pose;
    if (portrait) {
        return {x: 0, z: .52 - side * (2.28 + .73 * separate + extent * travel), depth: .59, span: 1};
    }
    return {x: center + side * (1.85 * gather + .75 * separate + extent * travel),
        z: 0, depth: 1, span: 1 - .58 * gather};
}
