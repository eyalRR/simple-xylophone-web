import {closeUp, crossing, ease, present, whereabouts} from './director.js';

// The direction of curious mode. docs/DIRECTION.md explains every rule, and
// tests/unit/film.test.mjs holds each landscape to them. All times are in seconds.
export const RULES = {
    arrival: 8,          // a first look at the place, before the first sign
    rest: 20,            // stillness between scenes
    restGrowth: 5,       // each rest is longer than the one before
    longestRest: 45,
    quiet: 30,           // after a touch, before the film may begin again
    asked: 3,            // when the viewer starts the film by hand
    retry: 5,            // before asking again for a picture that is not ready
    sign: 15,            // something stirs in the wide view before the picture changes
    sound: 5,            // the place is heard this long before it is seen up close
    dissolve: 5,
    hold: 40,            // the camera stands still while the subject acts
    empty: 5,            // and stays a moment after it has left
    push: .04,           // the only movement a close-up may have
    closest: 1.6,        // a frame hardly nearer than the wide view is not worth a scene
};
const {sign, sound, dissolve, hold, empty, push} = RULES;
const up = sign + dissolve, down = up + hold;
export const SCENE = down + dissolve;

// What the scene looks like at a moment. Everything follows from its clock.
export function sceneAt(time) {
    return {
        sign: Math.min(1, time / sign),
        opacity: ease((time - sign) / dissolve) * (1 - ease((time - down) / dissolve)),
        push: 1 + push * ease((time - sign) / (SCENE - sign)),
        // The subject's single action, from its entrance until it has gone.
        act: Math.max(0, Math.min(1, (time - up) / (hold - empty))),
        listen: ease((time - sign + sound) / 12) * (1 - ease((time - down + sound) / 12)),
        done: time >= SCENE,
    };
}

export function createFilm(world, random = Math.random) {
    const seen = new Set();
    let last = null, scenes = 0;
    return {
        rest: () => scenes ? Math.min(RULES.longestRest, RULES.rest + RULES.restGrowth * (scenes - 1)) : RULES.arrival,
        // Choose one subject and the frame that will wait for it, or null to stay with the place.
        next(aspect, flight) {
            const middle = (up + down) / 2;
            let name = null;
            if (last !== 'herons' && crossing(world, flight, up, down)) name = 'herons';
            else {
                const visible = present(world, aspect).filter(name => {
                    const {x, y} = whereabouts(name, aspect, world, flight);
                    return name !== last && x > .03 && x < .97 && y > .03 && y < .97 &&
                        closeUp(name, aspect, world, flight).zoom > RULES.closest;
                });
                if (visible.every(name => seen.has(name))) seen.clear();
                const pool = visible.filter(name => !seen.has(name));
                name = pool[Math.floor(random() * pool.length)] ?? null;
            }
            return name && {name, view: closeUp(name, aspect, world, flight, middle)};
        },
        complete(name) {
            seen.add(last = name);
            scenes++;
        },
    };
}
