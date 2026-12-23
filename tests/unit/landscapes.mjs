import {subjects as worlds, position} from '../../src/worlds/director.js';

// Stand-ins for the scene's clock, and what each painting can show at a given shape.
export const drifting = (ahead, name) => name === 'boat' ? {x: .85, y: .47, unit: .002}
    : name === 'butterflies' ? {x: .4, y: .36, unit: .002} : {x: 1.1, y: .2, unit: .001};
export const seenOn = (world, aspect) => {
    const tall = Number(aspect <= 2/3);
    const still = Object.keys(worlds[world]).filter(name => worlds[world][name][tall]).filter(name => {
        const {x} = position(name, aspect, world);
        return x > .015 && x < .985;
    });
    return [...still, ...{sunset: ['boat'], sakura: ['butterflies']}[world] ?? []];
};
