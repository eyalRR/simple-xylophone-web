import {NOISE} from './gl.js';
import {openWaterSource} from './swell.js';

export const vertex = `#version 300 es
in vec2 corner;
void main() { gl_Position = vec4(corner, 0, 1); }`;

// One plane of water seen from a low point above it. The sky, the far shore and the banks
// are the original painting. The water reflects that painting, and every strike sends out a
// wave whose length follows the note.
export const fragment = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 size;
uniform vec3 eye, look;
uniform float time, focal, pitch, horizon, banks, sunX, night, blend;
uniform vec2 span;                       // the painting across and down, per screen height
uniform float lineA, lineB;              // waterlines of the outgoing and incoming paintings
uniform sampler2D lakeA, lakeB, bankA, bankB;
uniform vec3 deep, shallow, thread, road, mist, glow;
uniform vec4 strikes[24];                // x, z, start, wave number
uniform vec4 raft[25];                   // floating bars: x, z and the direction of their length
uniform vec3 raftSize[25];               // half length, half width, how much is above the water
uniform vec4 raftTop[25];                // the colour of their sides, and how high they stand
uniform int afloat;
uniform vec2 much;                       // the size of the swell, and of the long wave under a bridge
uniform float sea, shoreline, wet, across; // how much surf there is, where it lands, and what it left
uniform vec2 swells[16];                 // the wave count and its strength, one second apart
uniform float sand[6];                   // how far up the water stood in the last moments
uniform vec2 beach[11];                  // the edge of the near bank in the painting

${NOISE}
${openWaterSource}

// A broad wave on its way in: how high it stands here, and how close it is to the beach.
vec2 swell(vec2 p) {
    float away = shoreline - p.y + .3 * sin(p.x * .42 + 1.) + .5 * (noise(vec2(p.x * .5, 3.)) - .5);
    float ahead = away / 1.15;
    if (ahead < -1. || ahead > 14.) return vec2(0, away);
    float at = clamp(ahead, 0., 14.9);
    vec2 s = mix(swells[int(at)], swells[int(at) + 1], fract(at));
    float crest = exp(2.4 * (cos(6.2832 * s.x) - 1.));
    return vec2(crest * (.3 + .7 * s.y) * smoothstep(14., 7., ahead), away);
}

vec2 fold(vec2 at) {
    at.x = 1. - abs(1. - abs(at.x));
    return vec2(at.x, clamp(at.y, .004, .996));
}

vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }

// at.x runs across the painting and at.y down from its waterline.
vec3 lake(vec2 at, float blur) {
    vec3 a = textureLod(lakeA, fold(at + vec2(0, lineA)), blur).rgb;
    if (blend <= 0.) return linear(a);
    return linear(mix(a, textureLod(lakeB, fold(at + vec2(0, lineB)), blur).rgb, blend));
}

vec4 bank(vec2 at, float blur) {
    vec4 a = textureLod(bankA, fold(at + vec2(0, lineA)), blur);
    return blend <= 0. ? a : mix(a, textureLod(bankB, fold(at + vec2(0, lineB)), blur), blend);
}

vec3 over(vec3 under, vec4 paint, float amount) {
    return paint.a < .004 ? under :
        mix(under, linear(paint.rgb / paint.a), min(1., paint.a * amount));
}

vec3 mirrored(vec3 ray) {
    float z = max(-ray.z, .08);
    vec2 at = vec2(.5 + ray.x / z * focal * span.x, -max(ray.y, 0.) / z * focal * span.y - .002);
    return over(lake(at, 3.2), bank(at, 3.2), banks);
}

float height(vec2 p) {
    float h = openWater(p, much, time);
    if (sea > 0.) h += sea * mix(.016, .040, banks) * (swell(p).x - .25);
    for (int i = 0; i < 24; i++) {
        vec4 s = strikes[i];
        float age = time - s.z;
        if (age < 0. || age > 9.) continue;
        float r = length(p - s.xy), behind = 2.3 * age - r;
        if (behind < -.3) continue;
        h += .058 * cos(6.2 * s.w * behind) * smoothstep(-.3, .25, behind)
            * exp(-behind * 1.05 - age * .36) / sqrt(.6 + r * .55);
    }
    return h;
}

// The floating bars as the water sees them: how close the nearest side is, the shade that is held
// under the edges, and the mirror image of the wood, bent by the same waves as the sky.
float bars(vec2 p, vec3 away, out float light, out vec4 image) {
    float nearest = 1e3, first = 1e3;
    light = 1.;
    image = vec4(0);
    for (int i = 0; i < afloat; i++) {
        vec2 axis = raft[i].zw, side = vec2(-axis.y, axis.x), d = p - raft[i].xy, extent = raftSize[i].xy;
        d = vec2(dot(d, axis), dot(d, side));
        vec2 q = abs(d) - extent;
        float there = raftSize[i].z, edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
        light *= 1. - .34 * there * smoothstep(.07 + .006 * (eye.z - p.y), 0., edge);
        // A bar that has left the water, or gone under it, has no waterline and no image.
        float high = raftTop[i].w, lying = smoothstep(.9, 1., there) * smoothstep(0., .02, high);
        if (lying <= 0.) continue;
        nearest = min(nearest, edge + .6 * (1. - lying));
        // Follow the reflected ray until it meets the bar, and see if it is still low enough there.
        vec2 v = vec2(dot(away.xz, axis), dot(away.xz, side));
        v += vec2(lessThan(abs(v), vec2(1e-4))) * 1e-4;
        vec2 a = (-extent - d) / v, b = (extent - d) / v;
        float enter = max(max(min(a.x, b.x), min(a.y, b.y)), 0.), leave = min(max(a.x, b.x), max(a.y, b.y));
        if (enter < leave && enter < first) {
            float y = enter * away.y;
            float seen = lying * smoothstep(high * 1.15, high * .8, y);
            if (seen > .01) {
                first = enter;
                image = vec4(raftTop[i].rgb * mix(.75, 1., clamp(y / high, 0., 1.)), seen);
            }
        }
    }
    return nearest;
}

vec3 water(vec3 ray, vec3 far, float drop, float coast) {
    float reach = -eye.y / ray.y;
    vec2 p = (eye + ray * reach).xz;
    if (much.y > 0.) for (int i = 0; i < 2; i++) {
        // Where bars float, the surface really stands higher and lower, so that both move as one.
        reach = (openWater(p, much, time) - eye.y) / ray.y;
        p = (eye + ray * reach).xz;
    }
    // Crests turn into the shallows and lose energy at the banks.
    p.y += coast * .48;
    float e = .012 + reach * .0035, h = height(p);
    vec2 slope = vec2(height(p + vec2(e, 0)) - h, height(p + vec2(0, e)) - h) / e;
    float calm = (1. - .68 * coast) / (1. + reach * .055);
    vec3 normal = normalize(vec3(-slope.x * calm, 1., -slope.y * calm));
    vec3 away = reflect(ray, normal);
    away.y = abs(away.y) + .004;
    away = normalize(away);

    vec3 body = mix(deep, shallow, clamp(.38 + h * 7. - slope.y * .9, 0., 1.));
    float mirror = .03 + .97 * pow(1. - max(dot(normal, -ray), 0.), 4.2);
    float shaded;
    vec4 image;
    float edge = bars(p, away, shaded, image);
    vec3 c = mix(body * shaded, mirrored(away) * mix(1., shaded, .35), min(mirror, .94));
    c = mix(c, image.rgb, image.a * max(mirror, .5));

    vec3 sun = normalize(vec3(sunX, mix(.135, .165, night), -1.));
    float facing = max(dot(away, sun), 0.);
    c += glow * (pow(facing, 420.) * mix(3.4, 1.9, night) + pow(facing, 90.) * mix(.20, .24, night))
        * mix(.75, .55, night);

    // Fine rows of light, bent by the height of the water.
    float rows = p.y * 2.6 + h * 15., w = fwidth(rows);
    float line = smoothstep(w * 1.5, w * .35, abs(fract(rows) - .5)) * smoothstep(.55, .12, w);
    float bearing = p.x / max(eye.z - p.y, .1) - sun.x;
    c = mix(c, mix(thread, road, exp(-bearing * bearing * 20.)),
        line * (1. - coast) * .41 * (.45 + smoothstep(0., .05, abs(h)) * .55));
    if (sea > 0. && banks > 0.) {
        // The last waves whiten along their crest just before the sand.
        vec2 s = swell(p);
        float lace = noise(p * vec2(5., 11.) + vec2(0, time * .4)) * .6 + noise(p * vec2(13., 27.)) * .4;
        c = mix(c, linear(vec3(.95, .89, .82)), sea * banks * (1. - coast) * smoothstep(2.6, .2, s.y) * smoothstep(.45, .95, s.x)
            * smoothstep(.34, .62, lace) * .55);
    }
    if (edge < .6) {
        // Small rings leave the sides of the bars, and a broken thread of light clings to them.
        float fine = .005 + reach * .0012, lap = noise(p * 7. + vec2(time * .25, -time * .17));
        float ring = smoothstep(.55, 1., cos(edge * 46. - time * 1.7 + lap * 2.6)) * exp(-edge * 11.);
        c = mix(c, mix(thread, road, .3), smoothstep(-fine * 2., 0., edge) * max(ring * .30, smoothstep(fine * 1.6, 0., edge) * .55 * smoothstep(.3, .7, lap)));
    }
    c = mix(c, mist, .55 * (1. - exp(-reach * .016)));
    // The painted far shore dissolves into the water.
    return mix(far, c, smoothstep(0., .05, drop));
}

// The thin sheet that runs up the sand with each wave, its white edge, and the damp it leaves.
vec3 swash(vec3 c, vec2 at, vec4 paint) {
    vec2 p = vec2(700. + (at.x - .5) * across, (at.y + mix(lineA, lineB, blend)) * 820.);
    float edge = beach[0].y;
    for (int i = 0; i < 10; i++) {
        edge = mix(edge, beach[i + 1].y, clamp((p.x - beach[i].x) / (beach[i + 1].x - beach[i].x), 0., 1.));
    }
    // The sandy cove narrows between the two headlands.
    float shelter = smoothstep(248., 363., p.x) * (1. - smoothstep(944., 1055., p.x));
    if (shelter <= 0.) return c;
    float inland = p.y - edge;
    if (inland < -26. || inland > 60.) return c;
    vec3 dry = c;
    // Each stretch of the beach answers the wave a moment earlier or later than the next.
    float when = noise(vec2(p.x * .011, 5.)) * 4.99;
    float run = mix(sand[int(when)], sand[int(when) + 1], fract(when));
    float bend = 11. * (noise(vec2(p.x * .021, 9.)) - .5) + 4. * (noise(vec2(p.x * .075, 2.)) - .5);
    float limit = -7. + (38. + bend) * run + bend * .4, gap = limit - inland;
    float damp = -7. + (38. + bend) * wet + bend * .4 - inland;
    c *= 1. - .28 * smoothstep(-2., 5., damp) * smoothstep(-6., 0., inland);
    float film = smoothstep(-.5, 1.5, gap);
    float lace = .55 * noise(vec2(p.x * .16, (inland + limit * .4) * .42))
        + .45 * noise(vec2(p.x * .4 + time * .1, (inland + limit * .5) * .95));
    vec3 sheet = linear(mix(vec3(.66, .60, .65), vec3(.88, .74, .70), smoothstep(26., 0., gap) * .6 + .3 * lace));
    c = mix(c, sheet, film * smoothstep(-16., 0., inland) * mix(.82, .46, smoothstep(0., 26., inland)));
    float rim = smoothstep(-1., .8, gap) * smoothstep(5.5 + 3. * lace, 1.2, gap);
    float trail = film * smoothstep(30., 4., gap) * smoothstep(.50, .66, lace);
    c = mix(c, linear(vec3(.985, .95, .90)), clamp(rim * (.35 + .75 * lace) + trail * .42, 0., .82)
        * smoothstep(-26., -8., inland) * smoothstep(.03, .2, run + .1));
    // The water passes behind the plants at its edge.
    return mix(dry, c, shelter * (1. - smoothstep(.01, .06, paint.g - paint.r)));
}

void main() {
    vec2 at = (gl_FragCoord.xy - .5 * size) / size.y;
    at = at / look.x + look.yz;
    vec2 place = vec2(.5 + at.x * span.x, (horizon - at.y) * span.y);
    vec3 far = lake(place, 0.), c = far;
    float cp = cos(pitch), sp = sin(pitch);
    vec3 ray = normalize(vec3(at, -focal));
    ray = vec3(ray.x, cp * ray.y - sp * ray.z, sp * ray.y + cp * ray.z);
    float coast = banks * smoothstep(.015, .55, bank(place, 5.).a);
    if (ray.y < -.0005) c = water(ray, far, horizon - at.y, coast);
    vec4 shore = bank(place, 0.);
    c = over(c, shore, banks);
    if (sea > 0. && banks > 0.) c = mix(c, swash(c, place, shore), sea * banks);
    c = pow(max(c, 0.), vec3(1. / 2.2));
    color = vec4(c + (hash(ivec2(gl_FragCoord.xy)) - .5) / 255., 1);
}`;
