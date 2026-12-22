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
        const x = 1.66*i + .14*sin(i*3.6);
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
        const x = i*1.2 + .09*cos(i*4);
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

function gallery(ctx,t) {
    ctx.fillStyle = '#485e4ac4';
    ctx.fillRect(-10,-7,20,5.25);
    // A recessed wall and a narrow floor, lit from the lantern.
    const pool = ctx.createRadialGradient(-1+.13*sin(t*1.76),-3.6,.2,-1,-3.6,5.7);
    pool.addColorStop(0,'#f6bf6eaa');
    pool.addColorStop(.44,'#b8855282');
    pool.addColorStop(1,'#304943ca');
    ctx.fillStyle = pool;
    ctx.fillRect(-5,-6.5,10,4.64);
    for(let i=-4;i<=4;i++) {
        brush(ctx,'#493f3675',.12,i,-5.92,i+.04*sin(i),-4,i,-2.46);
    }
    brush(ctx,'#374d41ce',.35,-5,-2.58,-.2,-2.51,5,-2.55);
    brush(ctx,'#cfad70bf',.24,-4.8,-2.19,-1,-2.28,5,-2.2);
    wash(ctx,'#fad28897',-.86,-2.06,1.5,.14);
    for (const side of [-1,1]) {
        const x = side < 0 ? -9.6 : 5.4;
        const screen = ctx.createLinearGradient(x,-5.95,x+.45*side,-2.1);
        screen.addColorStop(0,'#7f8068cc');
        screen.addColorStop(.38,'#dac795e6');
        screen.addColorStop(.77,'#e6d299d8');
        screen.addColorStop(1,'#a89871c2');
        ctx.fillStyle = screen;
        ctx.fillRect(x,-6,4.2,3.8);
        // Bamboo silhouettes behind the paper screens.
        const root = x+2+side;
        brush(ctx,'#616e575e',.13,root,-2.3,root-.38*side,-3.4,root-side,-4.6);
        for(let j=0;j<6;j++){
            const dx = (j%2 ? .36 : -.36)*side;
            wash(ctx,'#54694d42',root-side*.17*j+dx,-2.89-.31*j,.51,.12,-dx*1.64);
        }
        for (let j=1; j<5; j++) {
            const u = x + j*.84;
            brush(ctx, timber, .115, u,-6,u-.03,-4,u,-2.3);
        }
        for (const y of [-4.65,-3.21]) brush(ctx, timber, .16, x,y,x+2,y-.03,x+4.2,y);
    }
    for (const x of [-10,-5,5,10]) {
        brush(ctx, timber, .89, x, -.8, x+.07,-4,x,-7.6);
        brush(ctx, '#e6c68b9c', .18, x-.28,-1,x-.21,-4,x-.28,-6.7);
        brush(ctx, '#483a32a3',.13,x+.21,-1.46,x+.35,-3.2,x+.18,-5.35);
        for(const y of [-5.67,-5.32]) {
            brush(ctx,'#423f34',.28,x-.82,y,x,y+.07,x+.78,y);
            brush(ctx,'#bf9969',.1,x-.76,y-.12,x-.1,y-.07,x+.65,y-.13);
        }
        wash(ctx,glint,x-.08,-4.91,.12,.1);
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
    // Dappled cover immediately under the overhanging planks.
    for(let i=0;i<12;i++){
        const x=7.8+i*1.73;
        const y=.06+i*.45;
        const sway=.33*sin(t*.92+i);
        brush(ctx,'#315c4e58',.39,x-1,y+sway,x+.67,y+.12,x+2.4,y+.24);
        brush(ctx,'#45685831',.36,x-1.9+sway,y+.63,x+.6,y+.58,x+1.96,y+.75);
    }
    brush(ctx, timber, .77, 6, -1.04, 15, 1.3, 28, 4.28);
    ctx.fillStyle='#aa956d';
    ctx.fill(deck);
    ctx.save();
    ctx.clip(deck);
    for (let i=0; i<15; i++) {
        const x=5+i*1.67+.12*cos(4.78*i);
        const y=-1.61+i*.39;
        brush(ctx,i%3 ? '#d3bf9261':'#80614252',.57,x-.9,y+1.06,x+.67,y+.06,x+4,y-1.46);
        brush(ctx,'#79604566',.09,x-.65,y+.71,x+.87,y+.12+.21*cos(i),x+2.66,y-.85);
        wash(ctx,'#5643359a',x+.36,y+.06,.12,.08);
        brush(ctx,'#634f4096',.21,x-2,y+1,x,y,x+4,y-1.92);
        brush(ctx,glint,.12,x-1.5,y+1,x+.4,y,x+4.35,y-1.92);
    }
    ctx.restore();
    // A length of mooring line runs between the last two posts.
    brush(ctx,'#65563def',.18,23.1,2.15,25.15,4.31,27.8,3.19);
    brush(ctx,glint,.075,23.1,2.06,25.15,4.2,27.8,3.1);
    for (let i=0; i<5; i++) {
        const x = 9 + i*4.7;
        const y = -.69 + i*1.18;
        brush(ctx, '#756f59', .78, x, y-.97, x+.07,y+.2, x, y+2.08);
        brush(ctx, '#e7c583ab', .2, x-.18,y-.8,x-.13,y+.1,x-.18,y+1.87);
        wash(ctx, '#d2c193', x, y-.98,.41,.17);
        if (i>=3) {
            for(let j=0;j<3;j++) {
                const v = y-.7+j*.18;
                brush(ctx,'#d3be8c',.14,x-.45,v,x,v+.24,x+.45,v-.1);
            }
        }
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
            const gap = .31+.26*sin(i*13+t);
            const split = width*.77*cos(i*2);
            brush(ctx,'#506c5c46',.39+.14*cos(i),x-width,y,x-width*.4,y+.27*cos(i),x+split-gap,y);
            brush(ctx,'#506c5c3d',.43,x+split+gap,y,x+width*.6,y-.26*sin(i),x+width,y+.07);
            if(i%3) brush(ctx,'#e3d6a760',.12,x+split-1,y-.2,x+split,y-.29,x+split+1.3,y-.19);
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
    // A soft skirt of foliage breaks up the distant trunks at the waterline.
    for (let i=0; i<72; i++) {
        const x = i<56 ? 4+25*sin(i*4.93) : 4+(i%2 ? 1 : -1)*(26+(i-56)*.94);
        const y = Math.min(-3.8,-8+5*cos(i*7.5)-3*sin(.43*x));
        const fade = Math.min(1,(42-Math.abs(x-4))/17);
        ctx.save();
        ctx.globalAlpha *= fade;
        wash(ctx,'#617e5846',x,y,3.6+cos(i),2.8+sin(i*8),.4*sin(i));
        for (let j=0; j<4; j++) {
            const u=x+2.4*cos(j*9+i), v=y-1.7+sin(i*7+j);
            wash(ctx,j%3 ? '#637f4d54':'#c9c67c69',u,v,1+.45*sin(i+j),.44,.72*cos(j+i));
        }
        ctx.restore();
    }
    reflection(ctx, t);
    // A few broken wave crests beneath the far end of the pier.
    for (let i=0; i<13; i++) {
        const r=2.3+.32*i+.47*sin(.76*t-i*.49);
        const x=22+cos(i*3.9)*r, y=12+.51*i;
        brush(ctx,i%3 ? '#75957c4c':'#fff1be85',.17,x-r,y,x,y+.65*sin(i),x+r*.6,y-.14);
    }
    for(let i=0;i<38;i++) {
        const x=-1+20*sin(i*2.92);
        const y=-.62+.54*cos(i*1.7);
        const r=1.57+1.08*sin(i*3.6);
        wash(ctx, '#48664f62',x,y,r,.63+.28*cos(i),-.07);
        if (Math.abs(x)>10) {
            wash(ctx,'#6d815ca5',x,y-.53,r*.58,.51,.16*sin(i*5));
            brush(ctx,'#b9b7808a',.15,x-.61,y-.72,x-.3,y-1.12,x+.34,y-.81);
            brush(ctx,'#d0ce97a1',.13,x-.4,y,x-.64,y-1.3,x-1.2,y-1.6);
        }
    }
    gallery(ctx,t);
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
