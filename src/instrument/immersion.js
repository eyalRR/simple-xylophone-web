// How wood looks where it stands in water. Under the moving waterline a bar is dimmed and fades
// with depth, just above it the wood is dark and wet, and a thin line of light clings to it.
import {swellSource} from '../worlds/swell.js';

export function createImmersion(THREE) {
    const shared = {afloat: {value: 0}, waterTime: {value: 0}};
    return {
        update(afloat, time) {
            shared.afloat.value = afloat;
            shared.waterTime.value = time;
        },
        wet(material) {
            material.onBeforeCompile = shader => {
                Object.assign(shader.uniforms, shared);
                shader.vertexShader = shader.vertexShader
                    .replace('#include <common>', '#include <common>\nvarying vec3 inWorld;')
                    .replace('#include <project_vertex>', `#include <project_vertex>
                        vec4 standing = vec4(transformed, 1.);
                        #ifdef USE_INSTANCING
                            standing = instanceMatrix * standing;
                        #endif
                        inWorld = (modelMatrix * standing).xyz;`);
                shader.fragmentShader = shader.fragmentShader
                    .replace('#include <common>', `#include <common>
                        varying vec3 inWorld;
                        uniform float afloat, waterTime;
                        float waterline(vec2 p) {
                            float time = waterTime;
                            return ${swellSource};
                        }`)
                    .replace('#include <dithering_fragment>', `#include <dithering_fragment>
                        if (afloat > 0.) {
                            float above = inWorld.y - .55 * waterline(inWorld.xz), fine = fwidth(above);
                            float under = smoothstep(fine * .6, -fine * .6, above);
                            float damp = 1. - smoothstep(.008, .034, above);
                            gl_FragColor.rgb *= mix(vec3(1.), vec3(.58, .60, .62), damp);
                            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.86, .93, .89),
                                .34 * smoothstep(fine * 1.6, 0., abs(above - fine * .4)));
                            gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(.62, .86, .86), under);
                            gl_FragColor.a *= mix(1., .62 * exp(min(above, 0.) * 17.), under);
                            if (gl_FragColor.a < .01) discard;
                        }`);
            };
            return material;
        },
        // Only a floating bar lets the water show through.
        float(materials, on) {
            for (const material of materials) {
                material.transparent = on;
                material.needsUpdate = true;
            }
        },
    };
}
