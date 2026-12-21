import {subjects, fishPosition} from './director.js';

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
    ctx.fillStyle = '#d8e0c9';
    ctx.fill(feathers);
    brush(ctx, '#fff0cf', .64, -8, -12, 0, -17, 4, -15);
    brush(ctx, '#89a7a077', .58, -6, -10, 2, -11, 4, -13);
    for (let i = 0; i < 8; i++) {
        const x = -14 + i * 1.3;
        brush(ctx, i % 2 ? '#809f9670' : '#fff2cdab', .2 + .13 * sin(i),
            x, -9.7 + .55 * sin(i), x + 4, -10.5, x + 7, -12 - i * .28);
    }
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
    wash(ctx, '#e1e2c9', 6.75, -23, 3, 2);
    ctx.fillStyle = '#a37f4e';
    ctx.fill(beak);
    wash(ctx, ink, 7.45, -23.3, .57, .5);
    ctx.restore();
}

function bank(ctx, t) {
    wash(ctx, '#536d5f66', -1, -.4, 10, 1.1);
    brush(ctx, '#374f424d', 1.6, -12, 1, -5, -.3, 5, 0);
    egret(ctx, t);
    for (let i = 0; i < 24; i++) {
        const x = 11 * sin(7.9 * i);
        const y = .8 + sin(i * 3.6);
        const h = 2.8 + 2 * cos(i * 11);
        const bend = 3 * sin(i * 2) + .3 * sin(t);
        brush(ctx, i % 4 ? '#516f57b0' : '#d7c789b0', .25 + .15 * cos(i),
            x, y, x + .3 * bend, y - .8 * h, x + bend, y - h);
    }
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
    const {x, y} = fishPosition(t, phase);
    ctx.translate(x, y);
    wash(ctx, '#325e5738', -2, 3, 11 * size, 2.6 * size, heading);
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
    for (let i = 0; i < 9; i++) {
        const x = i * 1.32 - 5;
        const y = .7 * sin(i * 8);
        brush(ctx, i % 3 ? '#ffedbf62' : '#34554d4d', .36,
            x, y - 1, x - 1.5, y, x, y + 1);
    }
    ctx.scale(1, -1);
    ctx.fill(fin);
    wash(ctx, '#ffedbea3', 4, .8, 2.35, 1.7);
    wash(ctx, '#fff1c655', -2, -.9, 2.6, 1.05, -.3);
    wash(ctx, '#325248af', 7, 1.42, .59, .45);
    wash(ctx, '#325248af', 7, -1.42, .59, .45);
    ctx.restore();
    ctx.save();
    ctx.translate(0, 2.7 * sin(t + phase));
    brush(ctx, '#d9e4c191', .44, x - 10, y, x - 3, y - .6, x + 5, y);
    brush(ctx, '#93b8aa99', .92, x - 4, y + 2, x, y + 1.7, x + 12, y + 2);
    ctx.restore();
}

function shoal(ctx, t) {
    carp(ctx, t, .25, '#a77450a3', 1.5);
    ctx.translate(-7, -10);
    carp(ctx, t, 1.1, '#426a61a6', 1.02);
    ctx.translate(19, 34);
    carp(ctx, t, -.42, '#906b48a8', .87);
    for (let i = 0; i < 22; i++) {
        const x = -12 + 61 * sin(i * 27) + 5 * sin(t + i);
        const y = -12 + 33 * cos(i * 2.14);
        brush(ctx, i % 3 ? '#d4dfba80' : '#42676433', .58, x, y, x + 4, y - .4, x + 7 + i % 8, y);
    }
}

const pad = new Path2D('M0 0 L-10 -1 C-8 -6 9 -7 10 0 C10 5 -7 6 -10 .5 Z');
const pads = [[-25, 6, .83], [-13, -2, 1], [2, 3, 1.2], [16, -4, .74], [28, 1, .48]];
const petal = new Path2D('M0 0 C-1.9 -1.7 -1.4 -4.3 .14 -7 C1.35 -4.7 1.96 -2.1 0 0');
const wing = new Path2D('M0 0 C.6 1.3 1.38 4.9 .56 6.5 Q-.15 7.5 -.75 6.24 C-1.5 4.2 -.67 1.6 0 0');
const veins = new Path2D('M0 0 Q.72 3.6 .22 6.8 M.37 2.6 L-.75 3.9 M.38 3.8 L-.86 5 M.36 5 L-.65 6.1');

function blossom(ctx, t) {
    ctx.save();
    ctx.translate(-5, -1 + .55 * sin(t * .8 - .6));
    wash(ctx, '#32564d68', -1, .53, 7, 1.25);
    for (let i = -4; i <= 4; i++) {
        ctx.save();
        ctx.rotate(i * .337 + .08 * cos(i * 6.8));
        ctx.scale(1.2, 1.16 - .17 * sin(i * 2.1));
        ctx.fillStyle = i % 2 ? '#e1bba3' : '#f0ddbb';
        ctx.fill(petal);
        brush(ctx, '#fff3d8c9', .23, -.3, -.56, -1.86, -3.25, .14, -6.94);
        brush(ctx, '#b0786069', .21, 0, 0, .48, -2.1, .2, -5.9);
        ctx.restore();
    }
    wash(ctx, '#bc874e', 0, -1.5, 2.42, 1.28);
    for (let i = 0; i < 9; i++) {
        wash(ctx, '#fbe0a1', 1.87 * sin(i * 2), -1.94 + .63 * cos(i * 2), .26, .6, sin(i));
    }
    for (let side of [-1,1]) {
        wash(ctx, '#f8dec0', side * 2.8, -.39, 3.4, .92, -side * .19);
        brush(ctx, '#fff6d9', .22, 0, -.5, side * 3, -2, side * 6.2, -1);
    }
    ctx.restore();
}

function damselfly(ctx, t) {
    const x = 15 + 8 * sin(.68 * t) + 2 * cos(t * 1.7);
    const y = -14 + 3 * cos(t * 1.3);
    wash(ctx, '#32575438', x - 3, -1, 6.1, .79, -.11);
    ctx.translate(x, y);
    ctx.rotate(-.18 + .15 * sin(t));
    ctx.scale(1.33, 1.33);
    // The hind wings lag the front pair. Foreshortening and sweep rotate
    // around the wing roots while the thorax stays level.
    const beat = 13 * t + .52 * sin(t * 3);
    for (const side of [-1, 1]) {
        for (const rear of [true, false]) {
            const phase = beat - (rear ? 1.5 : 0);
            ctx.save();
            ctx.translate(rear ? .24 : 1.4, 0);
            ctx.scale(1, side);
            ctx.rotate((rear ? .58 : -.09) + .16 * sin(phase));
            ctx.scale(1, (.74 + .24 * cos(phase)) * (rear ? 1.1 : 1));
            ctx.fillStyle = rear ? '#f4eec89c' : '#e5efdcb3';
            ctx.fill(wing);
            ctx.strokeStyle = '#ffebbbdd';
            ctx.lineWidth = .14;
            ctx.stroke(wing);
            ctx.strokeStyle = '#52706694';
            ctx.lineWidth = .1;
            ctx.stroke(veins);
            wash(ctx, '#896e4dba', .54, 5.85, .16, .43, .13);
            ctx.restore();
        }
        brush(ctx, ink, .15, 1, 0, -.5, side * 1.52, -2.1, side * 1.18);
        brush(ctx, ink, .14, 1.6, 0, 2.5, side * 1.37, 1.1, side * 1.46);
    }
    brush(ctx, ink, .67, .4, 0, -3, -.06, -8, 1.2);
    for (let i = 1; i <= 7; i++) {
        wash(ctx, '#95b9a2', -i, -.09 + i*i*.018, .35, .15, -.033*i);
    }
    wash(ctx, '#305850', 1, 0, 1.65, .84);
    brush(ctx, '#cfd9a0', .29, 0, -.29, 1, -.73, 1.93, -.4);
    for (const side of [-1,1]) {
        wash(ctx, '#325652', 2.72, side * .48, .65, .59);
        wash(ctx, glint, 2.91, side * .48 - .28, .26, .17);
    }
}

function lilies(ctx, t, insectTime) {
    // Low broken rings spread from the stems, independent of the insect clock.
    for (let i = 0; i < 3; i++) {
        const phase = (t / 11 + i / 3) % 1;
        const radius = 12 + phase * 38;
        ctx.save();
        ctx.globalAlpha *= sin(phase * PI) ** 2;
        ctx.lineWidth = .24;
        for (const side of [0, PI]) {
            ctx.beginPath();
            ctx.ellipse(-5, 3, radius, radius * .31, -.06,
                side + .34 + .12 * i, side + 2.28 + .3 * i);
            ctx.strokeStyle = side ? '#42675c60' : '#e1deb88a';
            ctx.stroke();
        }
        ctx.restore();
    }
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
        for (let j = -2; j <= 2; j++) {
            brush(ctx, '#d9daa458', .21, -2, 0, 2, j * 1.25, 8 - j * j, j * 2);
        }
        const bead = 2 + 2.4 * sin(x);
        wash(ctx, '#3a6e589e', bead, -1.21, 1.02, .57);
        wash(ctx, '#bcd5a9b5', bead, -1.57, .83, .56);
        wash(ctx, '#fff3d7', bead + .22, -1.82, .36, .19);
        wash(ctx, glint, bead - 1.7, -.9, .31, .22);
        brush(ctx, glint, .62, -7, 6, 1, 7, 14, 5.4);
        ctx.restore();
    }
    blossom(ctx, t);
    damselfly(ctx, insectTime);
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

// Distant landing, tucked into the wooded bank. The gaps in the reflection
// follow the lake's surface even when the camera is still.
const roof = new Path2D('M-15 -7 Q-6 -9 -1 -15 Q5 -9 15 -7 Q5 -6 -15 -7');
function landing(ctx, t) {
    wash(ctx, '#68836d8c', 1, -.7, 21, 1.4);
    for (const x of [-10, -5, 6, 10]) {
        brush(ctx, '#536f5ce0', .84, x, -1, x, -5, x, -9);
        brush(ctx, '#ead5a488', .23, x + .4, -1, x + .4, -5, x + .4, -9);
    }
    ctx.fillStyle = '#60796a';
    ctx.fill(roof);
    brush(ctx, '#e6dcb2', .55, -14, -7.6, -5, -9, -1, -15);
    brush(ctx, '#486854', .75, -15, -7.8, -2, -5.6, 15, -7.8);
    brush(ctx, '#6c7360', .7, -1, -14, -1, -16, -1, -17);
    for (let i = -3; i <= 3; i++) {
        brush(ctx, '#adc0a675', .26, -1 + i, -12 + Math.abs(i), i * 2, -9, i * 3, -7);
    }
    brush(ctx, '#644e3f', .28, -1, -7, -1, -6, -1, -4.8);
    wash(ctx, '#d1bf91', -1, -4.8, 1.1, 1.6);
    wash(ctx, '#fae2a0', -1.3, -5, .42, .85);
    brush(ctx, '#78664c', .34, -1, -3.5, -.8, -3, -.9, -2.5);
    brush(ctx, '#586f59', .8, -11, -2, 0, -2, 12, -2);
    for (let i = 0; i < 5; i++) {
        const x = 9 + i * 4;
        brush(ctx, '#756f59', .72, x, .1, x, 2, x, 3 + i * .7);
    }
    brush(ctx, '#9e916d', 1.15, 7, -.6, 20, 3, 29, 4);
    brush(ctx, glint, .32, 7, -1, 20, 2.4, 29, 3.5);
    for (let i = 0; i < 57; ++i) {
        const x = 45 * sin(i * 4.6) + 2 * sin(t * .52 + i);
        const y = 3 + 26 * Math.pow(.5 + .5 * cos(i * 8.4), 2);
        const length = 2 + 7 * (.5 + .5 * sin(i * 7.8));
        brush(ctx, i % 4 ? '#5b806c31' : '#ece4b67c', .24 + .19 * cos(i),
            x, y, x + length * .4, y + .42 * sin(t + i), x + length, y);
    }
    for (let i = 0; i < 12; ++i) {
        const x = sin(8 * i) * 6 + sin(t * .54 + i);
        const y = 2.6 + i * .84;
        brush(ctx, i % 3 ? '#5b806c50' : '#f6db9f80', .55, x - 4, y, x, y - .3, x + 2, y);
    }
    for (let i = 0; i < 13; i++) {
        const x = -17 + sin(i * 46) * 6;
        const h = 2 + 9 * (.5 + .5 * sin(i * 2.1));
        brush(ctx, '#5d7966a6', .45, x, 0, x, -h / 2, x + 1, -h);
        wash(ctx, i % 2 ? '#6e8a70dc' : '#98a57ac9', x + 1, -h, 2.6, 2.3);
    }
}

function shallows(ctx, t) {
    // Broken submerged shadows follow the slope of a small gravel shelf.
    for (let i = 0; i < 42; i++) {
        const x = 48 * sin(7.2 * i) + 12 * cos(i * 13);
        const y = .18 * x + 12 * cos(i * 2.31);
        const r = .64 + 4.8 * Math.pow(.5 + .5 * sin(i * 9.7), 2.6);
        wash(ctx, '#486f662b', x, y + .8, r + .6, r * .52, -.15);
        ctx.fillStyle = i % 3 ? '#87967d6e' : '#b9ae8561';
        ctx.beginPath();
        ctx.moveTo(x - r, y + .15 * r);
        ctx.quadraticCurveTo(x - .6 * r, y - .6 * r, x + .3 * r * sin(i), y - .5 * r);
        ctx.quadraticCurveTo(x + .83 * r, y - .6 * r, x + r, y);
        ctx.quadraticCurveTo(x + .38 * r, y + r * (.6 + .4 * cos(i)), x - r, y + .15 * r);
        ctx.fill();
        brush(ctx, '#e5d9ab77', .44, x - r * .6, y, x, y - r * .6, x + r * .7, y - .4);
    }
    for (let i = 0; i < 7; i++) {
        const x = 30 * sin(4 * i) + 6 * cos(t * .34 + i);
        const y = -6 + 6 * cos(i * 9) + 1.6 * sin(t * .75 + i);
        brush(ctx, '#476f64a8', .54, x - 4, y + sin(t * 4 + i), x - 1, y, x, y);
        wash(ctx, '#476f64df', x, y, 2.38, .85);
        wash(ctx, '#e1d99c', x + .4, y - .18, .87, .25);
        wash(ctx, '#34564d', x + 1.43, y, .25, .26);
        brush(ctx, '#577f69c4', .58, x - 2, y, x - 3, y, x - 4, y - 1.2 + sin(t * 4 + i));
    }
}

const pelt = new Path2D('M-6 -3 C-3 -6 1 -8 4 -5.9 Q7 -4 6 -1.5 Q5 .4 1 -.4 L-3 -.2 Q-4 -1 -6 -3');
const muzzle = new Path2D('M-9 -2 Q-7 -5.9 -4 -6 C-1 -6 -1 -2 -4 -1 Q-7 -.45 -9 -2');
function fieldMouse(ctx, t) {
    ctx.save();
    ctx.translate(17, 1);
    ctx.scale(1.23, 1.23);
    brush(ctx, '#947e61', .65, 0, -.8, 8, 1, 15, -3);
    wash(ctx, '#556e535e', 0, 0, 8, 1);
    ctx.fillStyle = '#786b50';
    ctx.fill(pelt);
    ctx.save();
    ctx.clip(pelt);
    wash(ctx, '#c6a270c7', -.2, -5, 5.7, 3.1, -.24);
    brush(ctx, '#644f3b80', .5, 1, -.4, -1, -4.5, 3.1, -4.1);
    for (let i = 1; i <= 75; i++) {
        const x = 5.8 * sin(i * 17.4);
        const y = -3.6 + 3 * cos(i * 9.12);
        brush(ctx, i % 3 ? '#f8dca057' : '#634d4077', .16, x, y, x + .6, y - .1, x + 1, y + x * .14);
    }
    ctx.restore();
    ctx.rotate(.14 * Math.pow(.5 + .5 * sin(t * .98), 6));
    ctx.fillStyle = '#9a805d';
    ctx.fill(muzzle);
    brush(ctx, '#ead5a699', .64, -8.4, -1.9, -6.6, -.9, -4.7, -1.6);
    wash(ctx, '#79674e', -4.6, -5.6, 1.55, 1.84, .39);
    wash(ctx, '#c29d78', -4.9, -5.6, 1.03, 1.25);
    wash(ctx, '#3f5042', -6.6, -3.4, .59, .62);
    wash(ctx, '#f4e4b8', -6.7, -3.6, .18, .2);
    wash(ctx, '#4c5345', -8.65, -1.9, .55, .4);
    for (const tilt of [-1, 1]) brush(ctx, '#f9e8c8ad', .17, -7, -2, -9, -2, -11, -2 + tilt);
    ctx.restore();
}

function meadow(ctx, t) {
    // A broken band of grass crosses the paws and continues past the tail.
    for (let i = 0; i < 12; i++) {
        wash(ctx, '#49664e1a', 17 + 9 * sin(i), 1 + cos(i * 5), 3 + 2 * sin(i), .81, -.11);
    }
    fieldMouse(ctx, t);
    for (let i = 0; i < 29; i++) {
        const x = 20 + 12 * sin(i * 4.81);
        const h = 2.4 + 1.8 * sin(i * 11);
        const y = 2 + cos(4 * i);
        const dx = 2 * cos(i) + .37 * sin(t * .85);
        brush(ctx, i % 3 ? '#547554af' : '#d6c387bd', .32, x, y, x + dx * .35, y - h, x + dx, y - h);
    }
    for (let i = 0; i < 80; i++) {
        const x = 83 * sin(i * 49.3) + 11 * cos(i * 4);
        const y = 13 * cos(i * 3.7) + 3 - .14 * x + 6 * sin(.1 * x);
        const lean = 4 * cos(i * 4.2) + .56 * sin(t * .75 + x * .08);
        const h = 2 + 5 * (.5 + .5 * sin(i * 11));
        brush(ctx, i % 4 ? '#58765069' : '#e6d29eac', .42, x, y, x + lean * .27, y - 4, x + lean, y - h);
    }
    for (let i = 0; i < 33; ++i) {
        const x = 58 * cos(i * 16.4) + 18 * sin(i * 6);
        const y = 15 * sin(i * 3.82) - .17 * x + 6 * sin(.1 * x);
        const h = 3 + 13 * (.5 + .5 * cos(i * 3));
        const bend = 3 * sin(i * 11) + .85 * sin(t * .8 + x * .05);
        brush(ctx, '#5b775aab', .48, x, y, x, y - h * .75, x + bend, y - h);
        const side = sin(i * 7.5);
        wash(ctx, '#6d8969b8', x + 1.4 * side, y - 2.5, .43 + .24 * cos(i), 1.6 + .85 * side, .68 * side);
        brush(ctx, '#b8bc8287', .21, x, y - 1, x + side, y - 3, x + 2.7 * side, y - 4);
        if (i % 5 === 1) {
            for (let k = 0; k < 5; k++) {
                wash(ctx, k % 2 ? '#d1b47f' : '#dfcf9b', x + bend + .55 * sin(4 * k),
                    y - h + k * .95, .58, 1.18, .53 * sin(4 * k));
            }
        }
        if (i % 3) continue;
        for (let j = 0; j < 5; j++) {
            const a = 2 * PI * j / 5 + i + .17 * sin(i + j);
            wash(ctx, '#eee3bade', x + bend + sin(a), y - h + cos(a) * (.7 + .3 * sin(i)), .58, .86 + .31 * cos(i + j), -a);
        }
        wash(ctx, '#bb925d', x + bend, y - h, .62, .57);
    }
}

export function paintLife(ctx, width, height, time, tall, bankScale, grassScale, insectTime = time) {
    ctx.save();
    ctx.scale(width / (tall ? 640 : 1680), height / (tall ? 1160 : 984));
    ctx.lineCap = 'round';
    ctx.globalAlpha = .78;
    function place(draw, x, y, scale = .72) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        draw(ctx, time, insectTime);
        ctx.restore();
    }
    function onPlane(scale, draw, x, y) {
        ctx.save();
        const transform = ctx.getTransform();
        const cx = (ctx.canvas.width / 2 - transform.e) / transform.a;
        const cy = (ctx.canvas.height / 2 - transform.f) / transform.d;
        ctx.translate(cx * (1 - scale), cy * (1 - scale));
        ctx.scale(scale, scale);
        place(draw, x, y);
        ctx.restore();
    }
    place(landing, ...subjects.landing[Number(tall)], .64);
    place(shallows, ...subjects.shallows[Number(tall)], .86);
    onPlane(grassScale, meadow, ...subjects.meadow[Number(tall)]);
    onPlane(tall ? grassScale : bankScale, bank, ...subjects.bank[Number(tall)]);
    place(lilies, ...subjects.lilies[Number(tall)]);
    place(shoal, ...subjects.shoal[Number(tall)]);
    place(swifts, ...subjects.swifts[Number(tall)]);
    ctx.restore();
}
