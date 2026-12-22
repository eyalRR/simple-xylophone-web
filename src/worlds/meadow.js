import {brush, wash, ink, glint} from './valley-life.js';

const {sin, cos, PI} = Math;
const pelt = new Path2D('M-5 -4 C-3 -5.4 .6 -7.8 3.6 -6.3 Q6.5 -5.2 6.1 -2.3 L6.3 -2.5 Q6 -1 4 -.7 Q2 -.2 1 -.7 C-2 -.3 -4 -.9 -5 -4');
const muzzle = new Path2D('M-9 -2 Q-8 -2.7 -7.5 -3.6 C-6 -6.6 -2 -6.4 -2 -3 Q-2.1 -.9 -5 -1.2 L-4.8 -1 Q-8 -.9 -9 -2');
const ear = new Path2D('M-.35 .1 C-2.1 -.9 -2 -3.6 .27 -3.42 C2.3 -3.2 1.65 -.8 -.35 .1');
const tail = new Path2D('M4 -2 C7 .7 10 -1 12 -1.5 C14 -2.5 15 -3.6 12.6 -3.4');

// Stable, broken dry-brush marks. Each layer is a single stroke operation.
function fur(x0, width, count) {
    const paths = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < count; i++) {
        const x = x0 + width * ((i * .61803399) % 1);
        const y = -3.6 + sin(i * 9.12) * 3.3;
        const lift = .16 * x + .21 * cos(i * 11);
        const path = paths[i % 3];
        path.moveTo(x,y);
        path.quadraticCurveTo(x + .29, y - .16, x + .69 + .19 * sin(i), y + lift * .6);
    }
    return paths;
}
const backFur = fur(-4.8,11,240);
const cheekFur = fur(-8.6,6.4,115);

function coat(ctx, shape, hairs) {
    const pigment = ctx.createLinearGradient(0,-6.6,0,-.6);
    pigment.addColorStop(0,'#d7b679');
    pigment.addColorStop(.3,'#b69163');
    pigment.addColorStop(.69,'#86674d');
    pigment.addColorStop(.93,'#d4b781');
    ctx.save();
    ctx.fillStyle = pigment;
    ctx.fill(shape);
    ctx.clip(shape);
    const shades = ['#f6d5958d','#6e523a6a','#f9e6b556'];
    hairs.forEach((path,i) => {
        ctx.strokeStyle = shades[i];
        ctx.lineWidth = .064 + .025*i;
        ctx.stroke(path);
    });
    ctx.restore();
}

function fieldMouse(ctx, t) {
    ctx.save();
    ctx.translate(17, 1);
    ctx.scale(1.23, 1.23);
    wash(ctx, '#465d485e', -.6, -.2, 7.8, .91);
    wash(ctx, '#37493974', -.4, -.31, 5.3, .5);
    ctx.lineWidth = .39;
    ctx.strokeStyle = '#87674e';
    ctx.stroke(tail);
    brush(ctx, '#deb48d', .15, 8, -.54, 10, -.91, 12, -1.65);

    for (const x of [-4.5, -.3, 2.2]) {
        brush(ctx, '#8a664e', .5, x + .74, -1.83, x + .62, -.2, x - .54, -.22);
        for (let i = 0; i < 3; i++) {
            brush(ctx, '#dcb289', .16, x, -.54, x-.58, -.6, x-.87-i*.17, -.06-i*.14);
        }
    }

    ctx.save();
    ctx.scale(1, 1 + .018 * sin(t * 3.3));
    coat(ctx,pelt,backFur);
    brush(ctx, '#ffe2a584', .18, -.6, -6.1, 2.9, -7.56, 4.94, -5.21);
    brush(ctx, '#63452f7c', .26, 1.9, -.72, -.38, -4, 3.66, -4.04);
    brush(ctx, '#f1ce8f85', .15, 1.8, -1.7, 1.2, -3.6, 3.1, -3.86);
    brush(ctx, '#9b7957', .53, -2.65, -2.3, -2.8, -1.3, -3.85, -.45);
    ctx.restore();

    // Pivot at the shoulder. The ear follows with a much shorter flick.
    const listen = (.5 + .5 * sin(t * .98)) ** 6;
    ctx.translate(-3,-3);
    ctx.rotate(.18*listen + .014*sin(6*t));
    ctx.translate(3,3);
    wash(ctx, '#795d48', -5.66, -5.65, 1, 1.51, -.26);
    coat(ctx,muzzle,cheekFur);
    brush(ctx, '#fae4b39a', .33, -8.4, -1.9, -6.8, -.86, -4.9, -1.53);
    ctx.save();
    ctx.translate(-4.24,-4.21);
    ctx.rotate(.28 - .34 * (.5 + .5*cos(t*1.55)) ** 34);
    ctx.fillStyle = '#7c624d';
    ctx.fill(ear);
    wash(ctx, '#cf9c79', -.22, -1.94, 1.09, 1.21, -.13);
    wash(ctx, '#975f49ad', .04, -1.61, .76, .82);
    brush(ctx, glint, .13, -1.4, -2.5, -.62, -3.92, .82, -3.14);
    brush(ctx, '#ffc495a6', .24, -.04, -.55, -.67, -1.6, .41, -2.09);
    ctx.restore();

    ctx.save();
    ctx.translate(-6.4,-3.63);
    ctx.scale(1, 1 - .95 * (.5 + .5 * cos(t * 1.17 + 1.2)) ** 220);
    wash(ctx, '#dec38d', 0, .02, .81, .83);
    wash(ctx, '#393d32', 0, -.05, .7, .73);
    wash(ctx, ink, -.14, -.14, .48, .42);
    wash(ctx, '#fff1d4', -.18, -.36, .2, .18);
    wash(ctx, glint, .24, .23, .11, .09);
    ctx.restore();
    const sniff = sin(t*10)*(.03 + .09*listen);
    wash(ctx, '#59463b', -8.84, -2.05+sniff, .41, .27);
    wash(ctx, '#e8c29f', -8.94, -2.13+sniff, .14, .075);
    for (let i = -2; i <= 2; i++) {
        brush(ctx, '#f9e8c8c2', .061, -7.48, -2 + i*.094, -9.4, -2.61 + i*.28, -11.34+.25*i*i, -2+i*.84+sniff);
    }
    ctx.restore();
}

export function meadow(ctx, t) {
    // A broken band of grass crosses the paws and continues past the tail.
    for (let i = 0; i < 12; i++) {
        wash(ctx, '#49664e1a', 17 + 9 * sin(i), 1 + cos(i * 5), 3 + 2 * sin(i), .81, -.11);
    }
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
    fieldMouse(ctx, t);
    for (let i = 0; i < 34; i++) {
        const x = 19 + 12 * sin(i*6.9);
        const y = 2.34 + .88 * sin(i*13.2);
        const h = 1.9 + 1.55 * cos(i*4.5);
        const sway = sin(i*11) * 2 + .27 * sin(t*.8);
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x + sway*.3,y - h*.84,x + sway,y - h);
        ctx.quadraticCurveTo(x + sway*.36+.31,y - h*.71,x+.27,y);
        ctx.fillStyle = i%3 ? '#63815aad' : '#cec082b9';
        ctx.fill();
    }
}
