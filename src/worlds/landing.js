import {brush, wash, glint} from './valley-life.js';

const {sin, cos} = Math;
const timber = '#675d49';
const roof = new Path2D('M-15 -8.2 Q-6 -9 -1 -15 Q5 -9 15 -8 Q8 -6 -1 -6.4 Q-11 -6.6 -15 -8.2');
const shade = new Path2D('M-15 -8.2 Q-1 -5.2 15 -8 L11 -6.1 Q1 -4.9 -11 -6.1Z');
const deck = new Path2D('M5 -1.9 L10 -2 Q20 -.3 31 2.7 L28 4.1 Q15 1 5 -1.9');
const reed = new Path2D('M0 0 Q-.3 -1.7 3 -2.8 Q2 -1 .0 0');

// A fan of glazed ribs follows the sag of the tiled roof.
function canopy(ctx) {
    ctx.fillStyle = '#42594c';
    ctx.fill(shade);
    ctx.fillStyle = '#586f64';
    ctx.fill(roof);
    ctx.save();
    ctx.clip(roof);
    wash(ctx, '#95a0869a', -7, -11, 9, 3.8, -.38);
    for (let i = -9; i <= 9; i++) {
        const x = 1.66*i;
        const mid = -.7 + x*.33;
        brush(ctx, '#394f49ae', .33, -1, -15, mid, -9.4, x, -6);
        brush(ctx, '#c0c39994', .17, -1, -15, mid-.22, -9.5, x-.24, -6);
    }
    for (let i=0; i<5; i++) {
        brush(ctx, '#425a507d', .18, -13, -9-i, -2, -6-i*1.22, 13, -9-i);
    }
    ctx.restore();
    brush(ctx, '#dee0b7', .39, -14.8, -8.2, -6, -9, -1, -15);
    brush(ctx, '#a2aa8a', .32, -1, -15, 5, -9, 15, -8);
    brush(ctx, '#344f4a', .4, -15, -8.2, -.5, -4.6, 15, -8);
    for (let i=-12; i<=12; i++) {
        const x = i*1.2;
        wash(ctx, '#b7b48fbd', x, -6.33-.008*x*x, .32, .15);
    }
    brush(ctx, timber, .36, -1, -14, -1, -15, -1, -17);
    wash(ctx, '#776e50', -1, -15.27, .62, .58);
    wash(ctx, glint, -1.19, -15.55, .26, .18);
}

function lantern(ctx, t) {
    ctx.save();
    ctx.translate(-1,-5.8);
    ctx.rotate(.097*sin(t*1.76) + .048*sin(t*.64));
    brush(ctx, timber, .13, 0, 0, 0, .55, 0, .94);
    wash(ctx, '#b9693c', 0, 1.99, 1, 1.2);
    wash(ctx, '#edbc76', -.04, 2, .88, 1.16);
    wash(ctx, '#ffedab', -.19, 2, .49 + .05*cos(t*3), .91);
    for (let i=-2; i<=2; i++) {
        const w = .95 - i*i*.046;
        const y = 1.93 + i*.37;
        brush(ctx, '#955b388c', .085, -w, y, .06, y+.19, w, y);
    }
    for (const y of [.9,3.1]) wash(ctx, timber, 0, y, .55, .14);
    brush(ctx, '#9f512f', .24, 0, 3.12, .02, 3.64, .17*sin(t*1.8), 4.01);
    ctx.restore();
}

function gallery(ctx) {
    ctx.fillStyle = '#485e4ac4';
    ctx.fillRect(-10,-7,20,5.25);
    for (const side of [-1,1]) {
        const x = side < 0 ? -9.6 : 5.4;
        ctx.fillStyle = '#c4bb8bc2';
        ctx.fillRect(x,-6,4.2,3.8);
        for (let j=1; j<5; j++) {
            const u = x + j*.84;
            brush(ctx, timber, .115, u,-6,u-.03,-4,u,-2.3);
        }
        for (const y of [-4.65,-3.21]) brush(ctx, timber, .16, x,y,x+2,y-.03,x+4.2,y);
    }
    for (const x of [-10,-5,5,10]) {
        brush(ctx, timber, .89, x, -.8, x+.07,-4,x,-7.6);
        brush(ctx, '#e6c68b9c', .18, x-.28,-1,x-.21,-4,x-.28,-6.7);
        for (const side of [-1,1]) {
            brush(ctx, timber, .42, x,-4.5,x+side*.4,-5.4,x+side*1.6,-6.1);
        }
        wash(ctx, '#42584c', x, -1.38, .72, .49);
    }
    for (let i=-9; i<=9; i++) {
        if (i>3 && i<8) continue;
        brush(ctx, '#715e46', .2, i,-1.84,i,-2.23,i,-2.75);
    }
    for (const [a,b] of [[-10.5,3.2],[7.9,10.6]]) {
        brush(ctx, timber, .29, a,-2.7,(a+b)/2,-2.78,b,-2.7);
        brush(ctx, glint, .1, a,-2.86,(a+b)/2,-2.94,b,-2.86);
    }
    brush(ctx, '#435649', 1.31,-11,-1.17,0,-1.02,11.8,-1.24);
    brush(ctx, '#bfaa77', .27,-11,-1.76,0,-1.7,11.7,-1.85);
}

function jetty(ctx,t) {
    brush(ctx, timber, .77, 6, -1.04, 15, 1.3, 28, 4.28);
    ctx.fillStyle='#aa956d';
    ctx.fill(deck);
    ctx.save();
    ctx.clip(deck);
    for (let i=0; i<15; i++) {
        const x=5+i*1.67;
        const y=-1.61+i*.39;
        brush(ctx,'#634f4096',.21,x-2,y+1,x,y,x+4,y-1.92);
        brush(ctx,glint,.12,x-1.5,y+1,x+.4,y,x+4.35,y-1.92);
    }
    ctx.restore();
    for (let i=0; i<5; i++) {
        const x = 9 + i*4.7;
        const y = -.69 + i*1.18;
        brush(ctx, '#756f59', .78, x, y-.97, x+.07,y+.2, x, y+2.08);
        brush(ctx, '#e7c583ab', .2, x-.18,y-.8,x-.13,y+.1,x-.18,y+1.87);
        wash(ctx, '#d2c193', x, y-.98,.41,.17);
        const wave=.48*sin(t*1.4+i);
        brush(ctx, '#54756977', .54, x,y+2,x+wave,y+3,x-.26,y+4);
        brush(ctx, glint, .17,x-1+wave,y+2,x,y+2.3,x+1.3,y+2);
    }
}

function reflection(ctx, t) {
    for (let i=0; i<41; ++i) {
        const x=38*sin(i*4.6) + 1.7*sin(t*.52+i);
        const y=3+21*(.5+.5*cos(i*8.4))**2;
        const length=4+3*sin(i*7.8);
        brush(ctx,i%4 ? '#5b806c31':'#ece4b67c',.22+.16*cos(i),
            x,y,x+length*.4,y+.42*sin(t+i),x+length,y);
    }
    // Separate strokes carry the shadows of posts, eaves and lantern.
    for (let i=0; i<23; ++i) {
        const y = .42+i*.48;
        const x = sin(t*.78+i*1.2) + .81*cos(i*7);
        const width = 12.6 - Math.abs(y-5)*1.84;
        if (i<9) {
            for (const post of [-10,-5,5,10]) {
                brush(ctx,'#536c5954',.42,post+x-1,y,post+x,y+.12,post+x+1.2,y);
            }
        } else {
            brush(ctx,'#506c5c42',.57,x-width,y,x,y+.3*cos(i),x+width,y);
        }
        if (i<13) {
            const u=x-1-.6*sin(t*1.76);
            brush(ctx,i%3 ? '#f7d8919a':'#f6c48a60',.28,u-1,y,u,y-.14,u+1.21,y);
        }
    }
}

export function landing(ctx, t) {
    // The projected pavilion is often entirely outside the crop in macro views.
    const {a,d,e,f} = ctx.getTransform();
    if (e+48*a < 0 || e-48*a > ctx.canvas.width || f+26*d < 0 || f-18*d > ctx.canvas.height) return;
    reflection(ctx, t);
    wash(ctx, '#536d568c', 1, -.7, 21, 1.4);
    gallery(ctx);
    canopy(ctx);
    lantern(ctx,t);
    jetty(ctx,t);
    for (let i=0; i<14; i++) {
        const x=-16+sin(i*46)*6;
        const h=3+3*(1+sin(i*2.1));
        const sway=.37*sin(t*.58+i*.14);
        brush(ctx,'#557358b0',.28,x,0,x,-h/2,x+sway,-h);
        ctx.save();
        ctx.translate(x+sway,-h);
        ctx.scale(i%2 ? 1 : -.92,.72+.31*cos(i));
        ctx.fillStyle = i%3 ? '#5f8066dc':'#b5b77ac9';
        ctx.fill(reed);
        ctx.scale(-.76,.82);
        ctx.translate(0,.89);
        ctx.fill(reed);
        ctx.restore();
    }
}
