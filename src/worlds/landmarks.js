import {subjects} from './director.js';
import {brush, wash} from './valley-life.js';

// Places without a creature act through their light, smoke and water. The same marks tell a
// patient viewer where to look before any close-up.
const {sin, cos, PI} = Math;

function glow(ctx, x, y, radius, color, amount) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color + 'b8');
    light.addColorStop(.3, color + '4a');
    light.addColorStop(1, color + '00');
    ctx.save();
    ctx.globalAlpha *= amount;
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    ctx.restore();
}

const acts = {
    lighthouse(ctx, t, amount) {
        glow(ctx, 0, -16.6, 46, '#ffe9ad', amount * (.86 + .1 * sin(t * .5)));
        for (let i = 0; i < 9; i++) {
            const y = 60 + i * 5, x = 2.5 * sin(t * .6 + i * 1.7), width = 5 + 2 * cos(i * 2.6);
            ctx.save();
            ctx.globalAlpha *= amount * (.5 + .3 * sin(t * .7 + i));
            brush(ctx, '#ffeebd9e', .7, x - width, y, x, y - .5, x + width, y);
            ctx.restore();
        }
    },
    cabin(ctx, t, amount) {
        glow(ctx, 0, 6, 17, '#ffd894', amount * (.8 + .1 * sin(t * 1.3)));
        for (let i = 0; i < 26; i++) {
            const age = (t * .05 + i / 26) % 1;
            ctx.save();
            ctx.globalAlpha *= amount * sin(age * PI) * .13;
            wash(ctx, '#f1ede2', 7 + age * 13 + 2 * sin(age * 8 + t * .2), -13 - age * 32, 1.2 + age * 5.4, 1.1 + age * 3.6, -.3);
            ctx.restore();
        }
    },
    // Petals drift out from under the arch.
    bridge(ctx, t, amount, act = 0) {
        for (let i = 0; i < 9; i++) {
            const x = -74 + 20 * i + 46 * act + 3 * sin(t * .4 + i), y = 47 + 12 * sin(i * 2.4) + .5 * sin(t + i);
            ctx.save();
            ctx.globalAlpha *= amount;
            brush(ctx, '#f8eadb80', .4, x - 5, y + 1, x, y + .5, x + 6, y + 1);
            wash(ctx, i % 2 ? '#e6b3a6' : '#f3d0c2', x, y, 2.3, 1.1, sin(i + t * .2));
            ctx.restore();
        }
    },
    landing(ctx, t, amount) {
        glow(ctx, -.6, -2.6, 15, '#ffd991', amount * (.85 + .08 * sin(t * 1.76)));
    },
};

// Where the first ring opens, from the middle of the subject.
const rings = {shoal: [0, 0], lilies: [-14, 6], shallows: [8, 4], bridge: [0, 42]};
// On land a touch of sunlight falls on the place instead.
const sunlit = {meadow: [12, -3], bank: [0, -9]};

function ring(ctx, [x, y], sign) {
    for (const delay of [0, .22]) {
        const age = Math.max(0, Math.min(1, (sign - delay) / .78));
        const radius = 3 + 27 * age;
        ctx.save();
        ctx.globalAlpha *= sin(age * PI) * .8;
        ctx.beginPath();
        ctx.ellipse(x, y, radius, radius * .3, 0, 0, 2 * PI);
        ctx.strokeStyle = '#fbf3d9';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.restore();
    }
}

export function paintAct(ctx, {world, width, height, tall, time, name, sign, act, wide}) {
    if (!acts[name] && !(wide && (rings[name] || sunlit[name]))) return;
    ctx.save();
    ctx.scale(width / (tall ? 640 : 1680), height / (tall ? 1160 : 984));
    ctx.lineCap = 'round';
    ctx.translate(...subjects[world][name][Number(tall)]);
    if (wide && rings[name]) ring(ctx, rings[name], sign);
    if (wide && sunlit[name]) glow(ctx, ...sunlit[name], 24, '#fff2c4', .8 * sin(sign * PI));
    // The light swells before the picture changes and settles before it changes back.
    acts[name]?.(ctx, time, Math.min(1, sign * 1.2) * (1 - .75 * Math.max(0, (act - .7) / .3)), act);
    ctx.restore();
}
