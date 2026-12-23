// The slow swell of the open water: height, direction and pace of each wave. The shader draws
// it, and the bars of the path ride on it, so both come from this one list.
export const SWELL = [
    [.0120, .9, 1.7, .52],
    [.0085, -1.8, 2.3, .79],
    [.0050, 3.9, 3.1, -1.05],
    [.0032, -5.2, 6.7, 1.57],
    [.0018, 9.1, 11.3, -2.09],
];

const float = value => value.toFixed(4);
export const swellSource = SWELL.map(([height, x, z, pace]) =>
    `${float(height)} * sin(dot(p, vec2(${float(x)}, ${float(z)})) + ${float(pace)} * time)`).join('\n            + ');

// The ring that a strike sends out, as high as it stands at this distance and age.
export function ring(distance, age, pitch) {
    const behind = 2.3 * age - distance;
    if (age < 0 || age > 9 || behind < -.3) return 0;
    const t = Math.min(1, (behind + .3) / .55);
    return .058 * Math.cos(6.2 * pitch * behind) * t * t * (3 - 2 * t)
        * Math.exp(-behind * 1.05 - age * .36) / Math.sqrt(.6 + distance * .55);
}

// How high the water stands. A bar is too heavy for the finest waves, so it feels only the first three.
export function waterLevel(x, z, time, strikes = []) {
    let level = 0;
    for (const [height, across, along, pace] of SWELL.slice(0, 3)) {
        level += height * Math.sin(x * across + z * along + pace * time);
    }
    for (const [sx, sz, start, pitch] of strikes) level += ring(Math.hypot(x - sx, z - sz), time - start, pitch);
    return level;
}
