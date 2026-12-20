// All measurements are in the original illustration's space. The same marks
// are present at every viewing distance, even when they resolve to a single dot.
const {sin, cos, PI} = Math;
const ink = '#365e56';
const glint = '#f5e6baba';

function wash(ctx, color, x, y, rx, ry, angle = 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, 2 * PI);
    ctx.fill();
}

function brush(ctx, color, width, x, y, cx, cy, endX, endY) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(cx, cy, endX, endY);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
}

const body = new Path2D('M-14 -11 Q-2 -12 2 -16 Q10 -19 9 -13 C7 -7 -2 -6 -9 -10 Z');
const feathers = new Path2D('M-15 -10 C-6 -11 -3 -18 5 -15 Q8 -12 2 -10 L-6 -9 L-4 -10 Z');
const beak = new Path2D('M7 -24 L17 -21 L7 -22 Z');

function egret(ctx, t) {
    ctx.save();
    ctx.strokeStyle = ink;
    brush(ctx, ink, .85, -2, -10, -2, -4, -3, 0);
    brush(ctx, ink, .85, 2, -10, 2, -4, 4, -.2);
    ctx.fillStyle = '#b7cbc1';
    ctx.fill(body);
    ctx.fillStyle = '#e9e6ce';
    ctx.fill(feathers);
    brush(ctx, '#fff0cf', .64, -8, -12, 0, -17, 4, -15);
    brush(ctx, '#89a7a077', .58, -6, -10, 2, -11, 4, -13);
    // The long neck folds at the shoulder when the bird studies the water.
    ctx.translate(6, -13);
    ctx.rotate(.11 + .44 * Math.pow(.5 + .5 * sin(t * .68), 7));
    ctx.translate(-6, 13);
    ctx.beginPath();
    ctx.moveTo(6, -13);
    ctx.bezierCurveTo(11, -18, -2, -23, 7, -23);
    ctx.strokeStyle = '#e6e7d5';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    brush(ctx, '#b0c6b8', .9, 7.2, -12.7, 10, -16, 5, -20);
    wash(ctx, '#f2eace', 6.75, -23, 3, 2);
    ctx.fillStyle = '#a37f4e';
    ctx.fill(beak);
    wash(ctx, ink, 7.45, -23.3, .57, .5);
    ctx.restore();
}

function bank(ctx, t) {
    wash(ctx, '#536d5f66', -1, -.4, 10, 1.1);
    egret(ctx, t);
    for (let i = 0; i < 13; ++i) {
        const base = -16 + sin(i * 83) * 7;
        const tip = -5 - 8 * (.5 + .5 * cos(i * 14));
        const lean = 4 * sin(i * 2.4) + sin(t * .85 + i * .1);
        brush(ctx, i % 3 ? '#526e56bc' : '#bfb77e', .68, base, .4, base, tip * .6, base + lean, tip);
        if (i % 4 === 0) wash(ctx, '#988a5f', base + lean, tip, .65, 2, lean * .09);
    }
}

const carpBody = new Path2D('M-11 0 C-5 -2 5 -5 9 -1 Q11 1 7 2 Q2 4 -5 1 Z');
const fin = new Path2D('M3 1 Q1 5 -3 5 L-1 1 Z');
function carp(ctx, t, phase, color, size) {
    // Follow a shallow oval, turning the entire fish along the tangent.
    const angle = t * .19 + phase;
    const heading = Math.atan2(12 * cos(angle), -43 * sin(angle));
    ctx.save();
    ctx.translate(43 * cos(angle), 12 * sin(angle));
    ctx.rotate(heading);
    ctx.scale(size, size);
    const beat = sin(t * 3.4 + phase);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(-14, beat * 2, -16, beat * 3 - 2.7);
    ctx.quadraticCurveTo(-14, beat * 3, -16, beat * 3 + 2.7);
    ctx.quadraticCurveTo(-13, beat, -8, 0);
    ctx.fill();
    ctx.fill(carpBody);
    ctx.fill(fin);
    ctx.scale(1, -1);
    ctx.fill(fin);
    wash(ctx, '#ffedbe88', 4, .8, 2.35, 1.7);
    wash(ctx, '#fff1c655', -2, -.9, 2.6, 1.05, -.3);
    wash(ctx, '#325248af', 7, 1.42, .59, .45);
    wash(ctx, '#325248af', 7, -1.42, .59, .45);
    ctx.restore();
}

function shoal(ctx, t) {
    carp(ctx, t, .25, '#b06e46a3', 1.24);
    ctx.translate(-7, -10);
    carp(ctx, t, 1.1, '#426a61a6', .86);
    ctx.translate(19, 34);
    carp(ctx, t, -.42, '#846a49a8', .72);
    for (let i = 0; i < 22; i++) {
        const x = -12 + 61 * sin(i * 27) + 5 * sin(t + i);
        const y = -12 + 33 * cos(i * 2.14);
        brush(ctx, i % 3 ? '#d4dfba80' : '#42676433', .58, x, y, x + 4, y - .4, x + 7 + i % 8, y);
    }
}

const pad = new Path2D('M0 0 L-10 -1 C-8 -6 9 -7 10 0 C10 5 -7 6 -10 .5 Z');
const pads = [[-25, 6, .83], [-13, -2, 1], [2, 3, 1.2], [16, -4, .74], [28, 1, .48]];
function lilies(ctx, t) {
    for (const [x, y, size] of pads) {
        ctx.save();
        ctx.translate(x, y + .8 * sin(t * .8 + x * .07));
        ctx.scale(size, size);
        ctx.rotate(.19 * sin(x));
        wash(ctx, '#41685880', 0, 1.8, 10, 4);
        ctx.fillStyle = x > 0 ? '#7f9e77' : '#638b76';
        ctx.fill(pad);
        brush(ctx, '#c0c58c', .65, -9, -1.7, 0, -7, 8, -2.1);
        brush(ctx, '#d4cf914d', .6, -3, -.8, 2, -2, 7, -1.5);
        brush(ctx, glint, .62, -7, 6, 1, 7, 14, 5.4);
        ctx.restore();
    }
    for (let i = -3; i <= 3; i++) {
        wash(ctx, Math.abs(i) % 2 ? '#dcc6ac' : '#efe1c2', -5 + i, -5 + i * i * .28, 1.15, 3.8, i * .39);
    }
    wash(ctx, '#aa985c', -5, -1.6, 2.4, 1.1);
    // A damselfly briefly hovers above the leaves.
    ctx.translate(15 + 8 * sin(.68 * t) + 2 * cos(t * 1.7), -14 + 3 * cos(t * 1.3));
    ctx.rotate(-.18 + .15 * sin(t));
    for (const side of [-1, 1]) {
        const spread = side * (2.3 + .65 * cos(t * 13));
        wash(ctx, '#f0ebc8bb', -1, spread, 4.5, .85, -.7 * side);
        wash(ctx, '#efebccaa', 1, spread, 3.2, .69, -1.22 * side);
    }
    brush(ctx, ink, .9, 3, 0, -2, 0, -8, 1.2);
    wash(ctx, '#496c61', 3, 0, 1.2, 1.05);
    wash(ctx, glint, 2.8, -.5, .66, .35);
}

function swifts(ctx, t) {
    for (let i = 0; i < 2; i++) {
        const flight = t * .135 - i * .36;
        const x = 47 * sin(flight);
        const y = 8 * cos(flight) + 2 * sin(t * .65) + 6 * i;
        const wing = 2.4 + 1.9 * sin(t * 6 + i) * Math.pow(cos(t * .6), 6);
        brush(ctx, '#47685db3', .84, x - 5, y - wing, x - 1, y - 2.4, x, y);
        brush(ctx, '#47685db3', .84, x, y, x + 2, y - 2.4, x + 6, y - wing * .71);
    }
}

export function paintLife(ctx, width, height, time, tall) {
    ctx.save();
    ctx.scale(width / (tall ? 640 : 1680), height / (tall ? 1160 : 984));
    ctx.lineCap = 'round';
    function place(draw, x, y) {
        ctx.save();
        ctx.translate(x, y);
        draw(ctx, time);
        ctx.restore();
    }
    place(bank, tall ? 139 : 406, tall ? 919 : 661);
    place(lilies, tall ? 276 : 728, tall ? 786 : 690);
    place(shoal, tall ? 450 : 1120, tall ? 729 : 650);
    place(swifts, tall ? 421 : 1160, tall ? 223 : 166);
    ctx.restore();
}
