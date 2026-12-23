# Architecture

Simple Xylophone Web runs in the browser. The HTML shell and local assets work from a static host or directly from the packaged directory. `src/main.js` composes the instrument, audio, scenery, holiday player, and recorder. The repository root loads the source modules and stylesheets when served over HTTP. The build rewrites the entry point to load a classic script and bundled CSS so the packaged copy also opens directly from disk.

## Feature boundaries

| Module | Responsibility |
|---|---|
| `src/instrument` | One C4–C6 note map defines pitch, keyboard position, labels, and stereo position. Physical key codes work with either layout. Pointer and keyboard input use the same note callback. The compact DOM keyboard stays available in portrait and when Three.js or WebGL is unavailable. |
| `src/audio` | Owns the Web Audio context, mallet samples, instrument choice, ambience, and output connections. The context starts on user interaction. Playback features use the engine clock and their session's output. |
| `src/holidays` | Resolves the nearest supported event in Israel from the Jerusalem civil date through two days ahead. The current event determines the available songs. The picker and score scheduler handle countdown, pause, and resume. |
| `src/recordings` | Captures manual strikes, validates and saves takes, lists recordings, and schedules their replay. |
| `src/worlds` | Switches prepared landscape images, paints a fallback if a replacement image cannot load, and animates water and wildlife. Motion follows document visibility and the browser's reduced-motion preference. Calm keeps each landscape as quiet as it was painted. Curious mode adds creatures, the exploration camera, the film and the deep-zoom scene. |

## Living water

`src/worlds/water.js` covers the prepared picture with the same painting and a WebGL 2 lake. The landscape worker paints two layers with the code that made the pictures: the open lake with the far shore, and everything standing in front of it. The shader animates the lake, reflects both layers, and answers every strike with a wave from the bar's place on the screen.

`framing.js` places the painting for a gaze between the water at the player's feet (0) and the whole landscape (1). At 1 it matches the picture's cover fit exactly, so the exploration camera starts from the same frame. Wildlife uses the same placement. `calm.js` lifts the gaze while the fold ends and lowers it with the returning instrument. The fold's own timeline is unchanged.

The picture stays underneath. It is what players see without WebGL 2, on a software renderer, after a lost context, or when workers are unavailable. The water lowers its resolution before it drops frames, and draws every other frame while nothing is moving.

## The portrait path

On an upright screen the same bars float on the lake as a path. `src/instrument/path.js` designs each bar on the screen and lays it on the water through `framing.js`, so the Three.js camera and the water shader always share one view. The water reflects the sides of the bars and sends small rings out from them. `immersion.js` dims the wood below the moving waterline until it fades with depth, and wets it just above. Picking measures the distance to each bar in pixels, which gives the small far bars a wider reach.

The path floats as a bridge of planks on one water. `swell.js` holds the height of the open water as a function of place and time. The water shader draws it, `immersion.js` finds the waterline on the wood with it, and `waterUnder` gives its mean height and slopes under a whole plank. While bars float, a long wave joins the swell. It widens and rises with distance, because perspective hides the real swell on the far half. It fades as the fold begins, so the landscapes and the framed instrument never have it.

`bridge.js` solves 25 rigid planks with three motions each: height, tilt along the plank and pitch away from the player. The water carries every plank, and the ropes pull on the ends they are tied to. `FLOAT` holds the four settings: `sway` is the size of the waves, both drawn and felt, and the others are the tension, the period and the damping. A strike pushes its plank down where it is touched, and its ring moves the neighbours when it reaches them, up to a limit. `links.js` draws ropes of fixed length, which let go first when the fold begins. `tests/unit/swell.test.mjs` keeps the rules: every bar moves with the water around it, stays at its waterline, and does not part from its neighbours. With reduced motion the bridge stands still.

The path has no case, so the bars follow `barPose` from the fold's timeline and then sink from the centre outwards. A rotation during the fold derives the new pose from the same time. Without living water, portrait keeps the two framed rows and their shutters.

## Water and its sound

Each water recording has something to see. In the bamboo valley `brook.js` draws three small falls on the near bank, where the stream comes from. `brook-art.js` paints the stones and plants, and `brook-shader.js` moves the water between them. The falls appear with the bank as the gaze lifts, follow the exploration camera on the plane of the near grass, and are stamped into close-ups that include them.

On the sunset coast the picture follows the recording. `scripts/measure-surf.mjs` measures the loudness of `waves.mp3` once and writes `surf-data.js`. `surf.js` turns it into a run-up on the sand and a count of arriving waves, and `water-shader.js` draws both. While the track plays, `nature-audio.js` reports its position and the sea stays with it. The track starts from where the sea already is, so neither jumps. After replacing the recording, run the script again.

Without living water there are no falls and no surf, and the prepared picture shows as before. With reduced motion both stand still.

## Curious mode

`mode.js` holds one remembered choice and shows it in two places: over the water while playing, and in the landscape. A touch beside the bars surfaces the first one, moves the water, and never plays or records a note.

While playing, `play-life.js` places creatures around the instrument, and `valley-life.js` draws the same ones in the landscape. `framing().lift` moves each between its two places. The egret on the highest bar has its own canvas in `perch.js`, above the instrument and out of reach of touches.

`film.js` directs the scenes, by the rules in [DIRECTION.md](DIRECTION.md). `director.js` lists what each painting has to show and frames each subject. Travellers such as the boat take their place from the scene's clock. `shot.js` paints a still close-up aside and lays it over the wide view, so nothing travels between them. `exploration.js` runs the film and hands the camera to the player on any touch. Each creature has its own clock in `index.js`, and rests until the film calls it or the player comes closer. `valley.js` and its worker repaint any landscape at any distance. A repaint for the camera may add finer marks, but never draws from the shared random stream, so the prepared pictures stay the same.

## Audio and transport

A manual strike plays the selected sample and updates the view. During a recording it also appends the pitch and timestamp to the current take.

Holiday playback and recording share the explicit transport coordinator. Claiming the transport stops the previous owner. Holiday playback queues both sample voices behind separate gain lanes so switching instruments takes effect during playback. Recording replay replaces its output and reschedules queued future notes with the selected voice. Both features schedule audio ahead of visual feedback using the audio clock.

## Local storage and catalog

- `xylophone:take:v1:<id>` stores one JSON object with `id`, `created`, `duration`, and `notes`. Each note is `[elapsedMilliseconds, pitch, recordedInstrument]`. Replay follows the current instrument selection. Keep the key and data format readable across releases.
- `xylophone:last-holiday-song:<holidayId>` stores the last played song ID to vary future suggestions.
- `bamboo.curious` remembers the choice between calm (`off`, the default) and curious (`on`). Whether the film plays is not stored: it starts on every arrival.
- A holiday score uses BPM and note tuples `[pitch, startBeat, durationBeats, velocity]`. One beat represents a quarter note. The catalog groups scores by stable holiday ID.

The date lookup and take decoder can be tested directly. The browser suite verifies how the packaged HTML, feature controllers, and audio graph work together.
