# Directing curious mode

Curious mode borrows from nature films, which hold attention and calm at the same time. Curiosity comes from waiting. Calm comes from a camera that is never in a hurry.

These rules are not crossed. `src/worlds/film.js` holds their numbers in one place, and `tests/unit/film.test.mjs` runs an hour of film in every landscape and screen shape against them. If a rule cannot be kept, there is no scene, and the wide view stays.

1. **The place comes first.** Every scene begins and ends with the wide view. No close-up leads to another.
2. **The camera does not chase.** It stands still. A creature may leave the frame.
3. **No flying through the landscape.** Between the wide view and a close-up there is a five-second dissolve. A close-up may grow by 4% while it is watched.
4. **One actor at a time.** In the wide view creatures rest. Only the called one stirs, beside what already moves in calm mode.
5. **A sign before the reveal.** Fifteen seconds before a close-up something small happens in the right place: a ring on the water, a touch of light, a first movement.
6. **Stay.** A close-up lasts at least 25 seconds. A rest between scenes lasts at least 20.
7. **Always know where you are.** A subject fills at most a third of the frame's width.
8. **Sound never jumps.** In the valley the place is heard before it is seen, and fades before the picture does. The other landscapes keep one steady sound.
9. **The film settles down with the viewer.** Rests grow from 20 seconds to 45.
10. **The viewer is above the director.** The film plays on every arrival in curious mode, and a pause lasts for that visit. Any touch stops it at once. It returns only after half a minute of quiet, or when the viewer presses the camera button. While the film plays the phone's screen stays on, where the browser allows it.

11. **What is heard is seen.** Water sounds the way it looks. The valley's stream falls over three stone steps at the viewer's feet, and the waves of the coast reach the sand when they are heard. A new sound needs a visible source, and a new movement of water must not contradict the recording.

Every subject has one action with a beginning and an end: fish cross the frame, the egret bows once, the damselfly lands and leaves. Places without a creature act through light, smoke or petals.

## Adding a subject

Give it a place in `subjects`, a width and a frame in `frames`, and one action that reads `act` from 0 to 1. Finish the action before the close-up ends, so the place is left alone for a moment. A subject that keeps moving in the wide view, or that has to be followed, does not belong in the film.

## Where the rules come from

They come from what felt calm and what did not in versions 1.3 to 2.3, and from common practice in nature films and slow television. The numbers are a starting point, not a finding. Adjust them by watching for ten minutes without touching the screen.
