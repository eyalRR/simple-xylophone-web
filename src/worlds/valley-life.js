import {landing} from './landing.js';
import {meadow} from './meadow.js';
import {subjects, fishPosition, ease} from './director.js';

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

// `act` runs from 0 to 1 while a creature plays its scene. Without it, each keeps its own rhythm.
const during = (act, from, to) => ease((act - from) / (to - from));

function egret(ctx, t, act) {
    ctx.save();
    ctx.strokeStyle = ink;
    brush(ctx, ink, .85, -2, -10, -2, -4, -3, 0);
    brush(ctx, ink, .85, 2, -10, 2, -4, 4, -.2);
    for (const side of [-1,1]) {
        const foot = side < 0 ? -3 : 4;
        wash(ctx, '#4c6357', side * 2, -5.3, .53, .62);
        brush(ctx, '#e4c585aa', .31, foot, -.3, foot + 1, -.6, foot + 2, -.1);
        brush(ctx, '#567569', .21, foot, -.2, foot - .8, -.2, foot - 1, .3);
    }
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
    // Scapulars overlap the longer, shaded flight feathers.
    for (let i = 0; i < 6; i++) {
        const x = -7 + 1.5 * i, y = -12 - 1.6 * sin(i * .45);
        brush(ctx, '#8aa79e82', .23, x, y, x + .3, y + 1.6, x + 2, y + .1);
        brush(ctx, '#fff3dacc', .21, x + .1, y, x + .5, y + 1.1, x + 1.8, y);
    }
    // The long neck folds at the shoulder when the bird studies the water.
    ctx.translate(6, -13);
    // In its scene it bows once, waits, and looks up again.
    const bow = act === undefined ? Math.pow(.5 + .5 * sin(t * .68), 7)
        : during(act, .22, .5) * (1 - during(act, .68, .84));
    ctx.rotate(.11 + .44 * bow);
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
    brush(ctx, '#efd384', .36, 8, -23.68, 11, -22.96, 15, -21.65);
    brush(ctx, '#70593c', .15, 8.1, -22.92, 12, -22, 16.6, -21);
    brush(ctx, '#fff6dd', .35, 8.4, -24.1, 5, -26, 1, -22 + .36 * sin(t));
    brush(ctx, '#9bb7a6', .28, 4.3, -22.6, 4.8, -21.3, 7.2, -21.6);
    wash(ctx, '#d0ad65', 7.45, -23.3, .78, .73);
    wash(ctx, ink, 7.45, -23.3, .5, .47);
    wash(ctx, '#fff9d8', 7.59, -23.47, .15, .13);
    ctx.restore();
}

function bank(ctx, t, _, act) {
    wash(ctx, '#536d5f66', -1, -.4, 10, 1.1);
    brush(ctx, '#374f424d', 1.6, -12, 1, -5, -.3, 5, 0);
    egret(ctx, t, act);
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
        if (i % 4 === 0) {
            wash(ctx, '#988a5f', base + lean, tip, .65, 2, lean * .09);
            brush(ctx, '#e6c88dac', .21, base + lean, tip - 1.6, base + lean + .6, tip, base + lean, tip + 1);
        }
        wash(ctx, '#82916298', base + lean * .49, tip * .51, .43, 2.7, .21 * lean);
    }
}

const carpBody = new Path2D('M-11 0 C-5 -2 5 -5 9 -1 Q11 1 7 2 Q2 4 -5 1 Z');
const fin = new Path2D('M3 1 Q1 5 -3 5 L-1 1 Z');
function carp(ctx, t, phase, color, size, swim) {
    // Follow a shallow oval, turning the entire fish along the tangent.
    const angle = t * .19 + phase;
    const heading = swim?.heading ?? Math.atan2(12 * cos(angle), -43 * sin(angle));
    ctx.save();
    const {x, y} = swim ?? fishPosition(t, phase);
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
    for (let ray = -2; ray <= 2; ray++) {
        brush(ctx, '#f3dfaa70', .17, -10, 0, -13, beat + ray * .25, -15.4, beat * 2.8 + ray);
    }
    for (const side of [-1,1]) {
        ctx.save();
        ctx.scale(1,side);
        ctx.rotate(beat * .085);
        ctx.fillStyle = color;
        ctx.fill(fin);
        brush(ctx, '#ffe6a980', .17, 2, 2, 1, 3.7, -2.2, 4.7);
        brush(ctx, '#ffe6a980', .15, 1, 2, 0, 3.5, -2.3, 4.2);
        ctx.restore();
    }
    ctx.fillStyle = color;
    ctx.fill(carpBody);
    ctx.save();
    ctx.clip(carpBody);
    wash(ctx, '#ffedbe9a', 4, -.8, 2.35, 1.7, phase);
    wash(ctx, '#fff1c655', -2, .9, 2.6, 1.05, .3);
    brush(ctx, '#3f695a59', .67, -9, .5, 2, 3, 8, 1.9);
    for (let i = 0; i < 22; i++) {
        const u = Math.floor(i/3)*1.5 - 6 + (i%3 === 1 ? .7 : 0);
        const v = (i%3 - 1)*1.05 + .12 * sin(i*8 + phase);
        brush(ctx, i%4 ? '#ffedbf70' : '#34554d4d', .18,
            u, v - .62, u - 1.25, v, u, v + .62);
    }
    brush(ctx, '#fff2c19e', .24, -7, -.5, -1, -1.5, 3, -.7);
    ctx.restore();
    for (const side of [-1,1]) {
        brush(ctx, '#38594d72', .2, 4.9, .34 * side, 3.8, 1.9 * side, 5.7, 2.15 * side);
        wash(ctx, '#325248cf', 7, 1.42 * side, .51, .42);
        wash(ctx, glint, 7.19, 1.4 * side, .16, .13);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(0, 2.7 * sin(t + phase));
    brush(ctx, '#d9e4c191', .44, x - 10, y, x - 3, y - .6, x + 5, y);
    brush(ctx, '#93b8aa99', .92, x - 4, y + 2, x, y + 1.7, x + 12, y + 2);
    ctx.restore();
}

// In their scene the fish pass through the frame, one after another.
function passing(act, lag) {
    if (act === undefined) return;
    const x = -185 - lag + 430 * act;
    return {x, y: 9 * sin(x * .021 + lag), heading: Math.atan(.19 * cos(x * .021 + lag))};
}

function shoal(ctx, t, _, act) {
    carp(ctx, t, .25, '#a77450a3', 1.5, passing(act, 0));
    ctx.translate(-7, -10);
    carp(ctx, t, 1.1, '#426a61a6', 1.02, passing(act, 34));
    ctx.translate(19, 34);
    carp(ctx, t, -.42, '#906b48a8', .87, passing(act, 52));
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

// In its scene the damselfly comes in low, settles on the flower, waits, and leaves.
const visit = [[0, -125, -34], [.2, -16, -19], [.3, -5, -9.4], [.7, -5, -9.4], [.8, 8, -21], [1, 135, -50]];
function visiting(act) {
    const i = Math.max(1, visit.findIndex(([at]) => at >= act));
    const [from, x0, y0] = visit[i - 1], [to, x1, y1] = visit[i];
    const k = i === 1 ? sin((act / to) * PI / 2) : i === visit.length - 1 ? 1 - cos((act - from) / (to - from) * PI / 2)
        : ease((act - from) / (to - from));
    const rest = during(act, .27, .33) * (1 - during(act, .67, .71));
    return {x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, rest};
}

function damselflyPosition(t, act) {
    const guest = act === undefined ? null : visiting(act), rest = guest?.rest ?? 0;
    const x = guest ? guest.x + (1 - rest) * 1.6 * cos(t * 1.7) : 15 + 8 * sin(.68 * t) + 2 * cos(t * 1.7);
    const y = guest ? guest.y + (1 - rest) * 1.4 * cos(t * 1.3) : -14 + 3 * cos(t * 1.3);
    return {x, y, rest};
}

function damselfly(ctx, t, act) {
    const {x, y, rest} = damselflyPosition(t, act);
    wash(ctx, '#32575438', x - 3, -1, 6.1, .79, -.11);
    ctx.translate(x, y);
    ctx.rotate(-.18 + .15 * sin(t) * (1 - rest));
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
            // Settled wings only open and close with its breath.
            const wings = rest ? cos(phase) + (sin(t * .8) - cos(phase)) * rest : cos(phase);
            ctx.rotate((rear ? .58 : -.09) + .16 * sin(phase) * (1 - rest));
            ctx.scale(1, (.74 + .24 * wings) * (rear ? 1.1 : 1));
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

function lilies(ctx, t, insectTime, act) {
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
    damselfly(ctx, insectTime, act);
}

const swiftPass = act => -185 + 370 * act;
function swiftPosition(t, i) {
    const flight = t * .135 - i * .36;
    const x = 47 * sin(flight);
    const y = 8 * cos(flight) + 2 * sin(t * .65) + 6 * i;
    return {x, y, flight};
}

function swifts(ctx, t, _, act) {
    // In their scene they come from one side and leave by the other.
    if (act !== undefined) ctx.translate(swiftPass(act), 14 * sin(act * PI));
    for (let i = 0; i < 2; i++) {
        const {x, y, flight} = swiftPosition(t, i);
        const wing = 2.4 + 1.9 * sin(t * 6 + i) * Math.pow(cos(t * .6), 6);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(.22 * sin(flight));
        // Swept leading edges and a forked tail remain visible during glides.
        for (const side of [-1,1]) {
            ctx.save();
            ctx.scale(side, side === 1 ? .78 : 1);
            ctx.beginPath();
            ctx.moveTo(.1, .4);
            ctx.bezierCurveTo(2.6, -1.7, 3, -wing, 5.8, -wing);
            ctx.quadraticCurveTo(2.2, -wing - 1.3, 0, -.46);
            ctx.fillStyle = '#47685dd1';
            ctx.fill();
            brush(ctx, '#71907d9c', .14, 1, -1.4, 3.2, -wing, 4.7, -wing);
            brush(ctx, ink, .26, 0, .4, .3, 1, .78, 1.64);
            ctx.restore();
        }
        wash(ctx, '#3c5e54', 0, -.2, .68, 1.37);
        wash(ctx, '#d8dac4', 0, -.3, .38, .72);
        ctx.restore();
    }
}

function minnowPosition(t, i, act) {
    const x = 30 * sin(4 * i) + 6 * cos(t * .34 + i) + (act === undefined ? 0 : -145 + 290 * act);
    const y = -6 + 6 * cos(i * 9) + 1.6 * sin(t * .75 + i);
    return {x, y};
}

function shallows(ctx, t, _, act) {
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
        const {x, y} = minnowPosition(t, i, act);
        brush(ctx, '#476f64a8', .54, x - 4, y + sin(t * 4 + i), x - 1, y, x, y);
        wash(ctx, '#365c534f', x - 1.1, y + 1.6, 2.65, .69);
        wash(ctx, '#476f64df', x, y, 2.38, .85);
        brush(ctx, '#c1daad94', .16, x - 2, y, x, y - .95, x + 1.9, y - .28);
        brush(ctx, '#325e5794', .15, x + .85, y - .4, x + .23, y, x + .86, y + .6);
        wash(ctx, '#e1d99c', x + .4, y - .18, .87, .25);
        wash(ctx, '#34564d', x + 1.43, y, .25, .26);
        brush(ctx, '#577f69c4', .58, x - 2, y, x - 3, y, x - 4, y - 1.2 + sin(t * 4 + i));
    }
}

// The microphone follows the lead animal using the painting's clock.
export function creatureOffset(name, time, insectTime, act) {
    switch (name) {
        case 'swifts': {
            const bird = swiftPosition(time, 0);
            if (act !== undefined) {
                bird.x += swiftPass(act);
                bird.y += 14 * sin(act * PI);
            }
            return bird;
        }
        case 'shoal': return passing(act, 0) ?? fishPosition(time, .25);
        case 'shallows': return minnowPosition(time, 0, act);
        case 'lilies': return damselflyPosition(insectTime, act);
        case 'meadow': return {x: 17, y: -3};
        default: return {x: 0, y: 0};
    }
}

// In painting order: what to draw, its scale, and the plane it stands on.
const creatures = {
    landing: [landing, .64],
    shallows: [shallows, .86],
    meadow: [meadow, .72, () => 'grass'],
    bank: [bank, 1.45, tall => tall ? 'grass' : 'banks'],
    lilies: [lilies, .72],
    shoal: [shoal, .72],
    swifts: [swifts, .72],
};
const mix = (a, b, t) => a + (b - a) * t;

// `resting` gives a creature's place on the canvas while the instrument is played. With the
// gaze it moves out to its own place in the painting. The others appear with the banks.
// `time` may give each creature its own clock, and `presence` says who is there to be seen.
export function paintLife(ctx, {world, width, height, time, insectTime = time, tall, planes, alpha = 1, shore = 1, lift = 1, resting, presence, actor, act}) {
    ctx.save();
    ctx.scale(width / (tall ? 640 : 1680), height / (tall ? 1160 : 984));
    ctx.lineCap = 'round';
    for (const [name, [draw, size, plane]] of Object.entries(creatures)) {
        if (!subjects[world][name]) continue;
        let [x, y] = subjects[world][name][Number(tall)], scale = size;
        const rest = lift < 1 && resting?.(name);
        const opacity = alpha * (rest ? mix(rest.alpha, 1, lift) : shore) * (presence?.(name) ?? 1);
        if (opacity <= 0) continue;
        ctx.save();
        // What swims shows through the water. A bird on the bank does not.
        ctx.globalAlpha = (name === 'bank' ? 1 : .78) * opacity;
        if (rest) {
            const frame = ctx.getTransform();
            x = mix((rest.x - frame.e) / frame.a, x, lift);
            y = mix((rest.y - frame.f) / frame.d, y, lift);
            scale = mix(rest.scale / frame.a, size, lift);
        } else if (plane) {
            const near = planes[plane(tall)];
            const transform = ctx.getTransform();
            const cx = (ctx.canvas.width / 2 - transform.e) / transform.a;
            const cy = (ctx.canvas.height / 2 - transform.f) / transform.d;
            ctx.translate(cx * (1 - near), cy * (1 - near));
            ctx.scale(near, near);
        }
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        const {a,d,e,f} = ctx.getTransform();
        const reach = name === actor ? 260 : 105;
        if (e+reach*a >= 0 && e-reach*a <= ctx.canvas.width && f+80*d >= 0 && f-80*d <= ctx.canvas.height) {
            draw(ctx, typeof time === 'function' ? time(name) : time, insectTime, name === actor ? act : undefined);
        }
        ctx.restore();
    }
    ctx.restore();
}

export {creatures, brush, wash, glint, ink, carp, egret, lilies};
