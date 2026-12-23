import {ease} from './director.js';
import {brush, wash, ink, glint} from './valley-life.js';

const {sin, cos, PI} = Math;
const pelt = new Path2D('M-5 -4 C-3 -5.4 .6 -7.8 3.6 -6.3 Q6.5 -5.2 6.1 -2.3 L6.3 -2.5 Q6 -1 4 -.7 Q2 -.2 1 -.7 C-2 -.3 -4 -.9 -5 -4');
const muzzle = new Path2D('M-9 -2 Q-8 -2.7 -7.5 -3.6 C-6 -6.6 -2 -6.4 -2 -3 Q-2.1 -.9 -5 -1.2 L-4.8 -1 Q-8 -.9 -9 -2');
const ear = new Path2D('M-.35 .1 C-2.1 -.9 -2 -3.6 .27 -3.42 C2.3 -3.2 1.65 -.8 -.35 .1');
const tail = new Path2D('M4 -2.2 C7 .23 9 -1.05 11 -1.7 C13 -2.5 14 -3.72 11.56 -3.65 C13.84 -4 13.5 -2.4 11 -1.34 C9 -.58 7 1 4 -1.64Z');
const innerEar = new Path2D('M-.35 -.27 C-.66 -.67 -1.8 -2.65 -.54 -3.08 C1.1 -3.58 1.49 -1.62 .17 -1.04 Q-.52 -.85 -.35 -.27');
const haunch = new Path2D('M1.9 -.7 Q-.25 -2.53 1.72 -3.85 Q4.8 -4.9 5.38 -2.5 Q5.24 -1 1.9 -.7');
const snout = new Path2D('M-9.2 -2.16 Q-8.9 -2.46 -8.43 -2.18 Q-8.62 -1.66 -9.02 -1.84Z');

// Stable, broken dry-brush marks. Each layer is a single stroke operation.
function fur(x0, width, count) {
    const paths = [new Path2D(), new Path2D(), new Path2D()];
    // Seeded clumps turn down around the flank, shorter toward the muzzle.
    let seed = 89111 + count;
    const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296;
    for (let i = 0; i < count; i++) {
        const root = x0 + width * random();
        const height = -6.7 + 6.2 * random();
        const angle = root*.122 + .13 * sin(height*2) + .34 * (random()-.5);
        for (let j=0; j<3; j++) {
            const x = root + random()*.23, y = height + random()*.24;
            const length = (.26+.67*random())*(root < -5 ? .64 : 1);
            const path = paths[(i+j%2)%3];
            path.moveTo(x,y);
            path.quadraticCurveTo(x + length*.51, y + length*(angle*.33-.16),
                x + length, y + length*(angle + .26*(random()-.5)));
        }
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
    const shades = ['#f6d59591','#5a3c3068','#f9e6b565'];
    hairs.forEach((path,i) => {
        ctx.strokeStyle = shades[i];
        ctx.lineWidth = .032 + .014*i;
        ctx.stroke(path);
    });
    ctx.restore();
}

function fieldMouse(ctx, t, act) {
    ctx.save();
    ctx.translate(17, 1);
    ctx.scale(1.23, 1.23);
    wash(ctx, '#465d485e', -.6, -.2, 7.8, .91);
    wash(ctx, '#37493974', -.4, -.31, 5.3, .5);
    ctx.fillStyle = '#87674e';
    ctx.fill(tail);
    ctx.save();
    ctx.clip(tail);
    for (let i=0; i<12; i++) {
        const x=8+.34*i, y=-.41-.14*(x-8)-.026*(x-8)**2;
        brush(ctx, '#e3bb9280',.062,x,y-.26,x+.15,y-.21,x+.12,y+.04);
    }
    brush(ctx, '#deb48d', .15, 8, -.66, 10, -1.04, 12, -2.06);
    ctx.restore();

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
    const flank = ctx.createRadialGradient(3,-2.4,.28,3,-2.4,2.6);
    flank.addColorStop(0,'#f2d09573');
    flank.addColorStop(1,'#68473552');
    ctx.fillStyle = flank;
    ctx.fill(haunch);
    brush(ctx, '#63452f7c', .14, 1.9, -.72, -.38, -4, 3.66, -4.04);
    brush(ctx, '#f1ce8f85', .15, 1.8, -1.7, 1.2, -3.6, 3.1, -3.86);
    brush(ctx, '#9b7957', .53, -2.65, -2.3, -2.8, -1.3, -3.85, -.45);
    ctx.restore();

    // Pivot at the shoulder. The ear follows with a much shorter flick.
    // In its scene it stops to listen once, for a long moment.
    const listen = act === undefined ? (.5 + .5 * sin(t * .98)) ** 6
        : ease((act - .3) / .1) * (1 - ease((act - .66) / .12));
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
    const blush = ctx.createLinearGradient(-.83,-3.1,.52,-.6);
    blush.addColorStop(0,'#f1c498');
    blush.addColorStop(.57,'#c88d70');
    blush.addColorStop(1,'#835540');
    ctx.fillStyle = blush;
    ctx.fill(innerEar);
    for(let i=0;i<8;i++) {
        const x = -.34 + .15*i;
        brush(ctx,'#9e5c4c64',.046,.02,-1.24,x,-2.23,x-.44,-2.95+.23*sin(i*1.7));
    }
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
    brush(ctx,'#795043c0',.085,-8.8,-1.93+sniff,-8.47,-1.41,-7.95,-1.74);
    ctx.save();
    ctx.translate(0,sniff);
    ctx.fillStyle = '#67493d';
    ctx.fill(snout);
    wash(ctx,'#362f29',-8.82,-2.06,.11,.063,-.33);
    ctx.restore();
    wash(ctx, '#e8c29f', -8.94, -2.13+sniff, .14, .075);
    for (let i = -2; i <= 2; i++) {
        brush(ctx, '#f9e8c8c2', .061, -7.48, -2 + i*.094, -9.4, -2.61 + i*.28, -11.34+.25*i*i, -2+i*.84+sniff+.21*sin(i+3*t));
    }
    ctx.restore();
}

// Two uneven margins meet at one point, in the same breeze as the seed head.
function blade(ctx,x,y,lean,h,width,pigment) {
    const mid = x+lean*.21;
    ctx.fillStyle = pigment;
    ctx.beginPath();
    ctx.moveTo(x-width*.38,y);
    ctx.quadraticCurveTo(mid-width*.79,y-h*.96,x+lean,y-h);
    ctx.quadraticCurveTo(mid+width*.58,y-h*.79,x+width*.38,y);
    ctx.fill();
}

export function meadow(ctx, t, _, act) {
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
        blade(ctx,x,y,lean,h,.57+.23*sin(i*4.6),i%4 ? '#5876507c' : '#dfce93ad');
        if(i%3) blade(ctx,x+.3,y+.16,-lean*.58,h*(.68+.21*sin(i)),.41,'#57774d61');
    }
    for (let i = 0; i < 33; ++i) {
        const x = 58 * cos(i * 16.4) + 18 * sin(i * 6);
        const y = 15 * sin(i * 3.82) - .17 * x + 6 * sin(.1 * x);
        const h = 3 + 13 * (.5 + .5 * cos(i * 3));
        const bend = 3 * sin(i * 11) + .85 * sin(t * .8 + x * .05);
        blade(ctx,x,y,bend,h,.48,'#5b775aab');
        if(i%3===0 || i%5===1)
            brush(ctx, '#556c4ed0', .14, x,y,x+bend*.21,y-h*.87,x+bend,y-h);
        const side = sin(i * 7.5);
        blade(ctx,x,y-.44,2.73*side,3.8+.85*side,.84+.23*cos(i),'#6d8969b8');
        brush(ctx, '#b8bc8287', .21, x, y - 1, x + side, y - 3, x + 2.7 * side, y - 4);
        if (i % 5 === 1 && i % 3 && h > 6) {
            for (let k = 0; k < 5; k++) {
                wash(ctx, k % 2 ? '#d1b47f' : '#dfcf9b', x + bend + .55 * sin(4 * k),
                    y - h + k * .95, .58, 1.18, .53 * sin(4 * k));
            }
        }
        if (i % 3) continue;
        for (let j = 0; j < 5; j++) {
            const a = 2 * PI * j / 5 + i + .17 * sin(i + j);
            const u=x+bend+sin(a), v=y-h+cos(a)*(.7+.3*sin(i));
            wash(ctx, j%2 ? '#eee3bade' : '#fae9bcdd',u,v,.58,.86+.31*cos(i+j),-a);
            brush(ctx,'#b49464a0',.06,x+bend,y-h,u+.16,v,u+.57*sin(a),v+.57*cos(a));
        }
        wash(ctx, '#bb925d', x + bend, y - h, .62, .57);
        for(let j=0;j<7;j++) wash(ctx,j%2?'#ead185':'#946f47b0',
            x+bend+.44*cos(j*2.7),y-h+.34*sin(j*2.7),.12,.14);
    }
    // Irregular islands of clover with the shaded undersides nearest the soil.
    for (const [x,y] of [[-15,5],[-3,13],[7,9],[10,11],[29,6],[32,7],[34,10],[13,18],[4,-4],[49,-8]]) {
        wash(ctx,'#48654425',x,y,2.7,.66,-.19);
        for (let j=0; j<3+1.6*sin(x); j++) {
            const u = x+1.8*sin(j*5+x)+.18*sin(t*.65+y);
            const v = y-1.7-1.2*cos(j*4+y);
            brush(ctx,'#56724c93',.105,x,y,x+.11,v+.42,u,v);
            for (let k=-1; k<=1; k++) {
                const angle = k*1.3+.4*sin(x+j);
                const a = u+.46*sin(angle), b = v-.5*cos(angle);
                wash(ctx,k ? '#65814eb3':'#84964be0',a,b,.4,.62,angle);
                brush(ctx,'#dbce8a84',.069,u,v,a,b,a+.14*sin(angle),b-.23*cos(angle));
            }
        }
    }
    fieldMouse(ctx, t, act);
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
