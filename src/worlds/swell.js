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

// What a floating plank feels of the swell: its mean height over the whole plank, and the slope
// that fits it best from end to end. A wave shorter than the plank mostly cancels itself out.
export function swellUnder({x, z, along, length, width}, time) {
    let heave = 0, tilt = 0;
    const mean = k => Math.abs(k) < 1e-4 ? 1 : Math.sin(k) / k;
    for (const [height, wx, wz, pace] of SWELL) {
        const phase = x * wx + z * wz + pace * time;
        const k = (wx * along.x + wz * along.z) * length / 2;
        const across = mean((wx * along.z - wz * along.x) * width / 2);
        heave += height * Math.sin(phase) * mean(k) * across;
        const slope = Math.abs(k) < 1e-3 ? k : 3 * (Math.sin(k) - k * Math.cos(k)) / (k * k);
        tilt += height * Math.cos(phase) * slope / (length / 2) * across;
    }
    return {heave, tilt};
}
