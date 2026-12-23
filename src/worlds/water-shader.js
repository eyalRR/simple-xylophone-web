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
uniform int afloat;

float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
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
    float h = .0120 * sin(dot(p, vec2( .9,  1.7)) + .52 * time)
            + .0085 * sin(dot(p, vec2(-1.8, 2.3)) + .79 * time)
            + .0050 * sin(dot(p, vec2( 3.9, 3.1)) - 1.05 * time)
            + .0032 * sin(dot(p, vec2(-5.2, 6.7)) + 1.57 * time)
            + .0018 * sin(dot(p, vec2( 9.1, 11.3)) - 2.09 * time);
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

// The soft shade a floating bar leaves on the water around it.
float shade(vec2 p) {
    float light = 1.;
    for (int i = 0; i < afloat; i++) {
        vec2 d = p - raft[i].xy - vec2(-.05, .05), axis = raft[i].zw;
        d = abs(vec2(dot(d, axis), dot(d, vec2(-axis.y, axis.x)))) - raftSize[i].xy;
        float edge = length(max(d, 0.)) + min(max(d.x, d.y), 0.);
        light *= 1. - .5 * raftSize[i].z * smoothstep(1.4, -.7, edge / (.16 + .02 * (eye.z - p.y)));
    }
    return light;
}

vec3 water(vec3 ray, vec3 far, float drop) {
    float reach = -eye.y / ray.y;
    vec2 p = (eye + ray * reach).xz;
    float e = .012 + reach * .0035, h = height(p);
    vec2 slope = vec2(height(p + vec2(e, 0)) - h, height(p + vec2(0, e)) - h) / e;
    float calm = 1. / (1. + reach * .055);
    vec3 normal = normalize(vec3(-slope.x * calm, 1., -slope.y * calm));
    vec3 away = reflect(ray, normal);
    away.y = abs(away.y) + .004;
    away = normalize(away);

    vec3 body = mix(deep, shallow, clamp(.38 + h * 7. - slope.y * .9, 0., 1.));
    float mirror = .03 + .97 * pow(1. - max(dot(normal, -ray), 0.), 4.2);
    float shaded = shade(p);
    vec3 c = mix(body * shaded, mirrored(away) * mix(1., shaded, .35), min(mirror, .94));

    vec3 sun = normalize(vec3(sunX, mix(.135, .165, night), -1.));
    float facing = max(dot(away, sun), 0.);
    c += glow * (pow(facing, 420.) * mix(3.4, 1.9, night) + pow(facing, 90.) * mix(.20, .24, night))
        * mix(.75, .55, night);

    // Fine rows of light, bent by the height of the water.
    float rows = p.y * 2.6 + h * 15., w = fwidth(rows);
    float line = smoothstep(w * 1.5, w * .35, abs(fract(rows) - .5)) * smoothstep(.55, .12, w);
    float bearing = p.x / max(eye.z - p.y, .1) - sun.x;
    c = mix(c, mix(thread, road, exp(-bearing * bearing * 20.)),
        line * .41 * (.45 + smoothstep(0., .05, abs(h)) * .55));
    c = mix(c, mist, .55 * (1. - exp(-reach * .016)));
    // The painted far shore dissolves into the water.
    return mix(far, c, smoothstep(0., .05, drop));
}

void main() {
    vec2 at = (gl_FragCoord.xy - .5 * size) / size.y;
    at = at / look.x + look.yz;
    vec2 place = vec2(.5 + at.x * span.x, (horizon - at.y) * span.y);
    vec3 far = lake(place, 0.), c = far;
    float cp = cos(pitch), sp = sin(pitch);
    vec3 ray = normalize(vec3(at, -focal));
    ray = vec3(ray.x, cp * ray.y - sp * ray.z, sp * ray.y + cp * ray.z);
    if (ray.y < -.0005) c = water(ray, far, horizon - at.y);
    c = over(c, bank(place, 0.), banks);
    c = pow(max(c, 0.), vec3(1. / 2.2));
    color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1);
}`;
