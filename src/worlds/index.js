import {insectClock, position} from './director.js';
import {paintAct} from './landmarks.js';
import {creatureOffset, creatures, paintLife} from './valley-life.js';
import {paintExtras, perched, restingPlace} from './play-life.js';
import {planeScale} from './valley.js';
import {createBrook} from './brook.js';
import {createWater} from './water.js';
import {W, H, settings, viewport, paintWorldPreview, wildlife, leadBird, boatAt, butterflyAt} from './artwork.js';

export function initWorlds(stage, onWater = () => {}, surfHeard = () => null) {
    const narrowView = '(max-aspect-ratio: 2/3)';
    let activeKey = 'bamboo', requestedKey = activeKey;
    let landscape = stage.querySelector('picture');
    let flightBand;
    let lastView = -Infinity, lastFrame = 0, elapsed = 0, animation;
    const motion = document.createElement('canvas');
    motion.className = 'world-motion';
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    function sizeCanvas(canvas) {
        const ratio = Math.min(devicePixelRatio || 1, 1.5, 1900 / Math.max(stage.clientWidth,1));
        canvas.width = Math.max(1,Math.round(stage.clientWidth * ratio));
        canvas.height = Math.max(1,Math.round(stage.clientHeight * ratio));
    }
    const advanceInsect = insectClock();
    let insectTime = 0;
    let camera = {zoom: 1, x: 0, y: 0};
    // The extra creatures belong to curious mode. They fade in and out with it.
    let curious = false, curiosity = 0;
    let perch, perchTime = 0;
    motion.addEventListener('valleyview', event => {
        camera = event.detail;
        water?.follow(camera);
        lastView = performance.now();
        paintMotion();
    });
    function flightView() {
        let view = viewport(motion);
        if (landscape?.tagName === 'PICTURE' && matchMedia(narrowView).matches) {
            const ratio = Math.max(motion.width / 640, motion.height / 1160);
            const scale = ratio * (1160 / H);
            const x = (motion.width - W * scale) / 2;
            view = {scale, x, y:(motion.height-H*scale)/2, left:-x/scale, right:(motion.width-x)/scale};
        }
        const placed = water?.place();
        if (placed) {
            // Birds, boats and creatures move with the painting as the gaze lifts.
            const ratio = motion.width / stage.clientWidth;
            const scale = placed.scale * ratio, x = placed.x * ratio;
            view = {scale, x, y: placed.y * ratio, left: -x / scale, right: (motion.width - x) / scale};
        }
        const sceneY = y => (y * motion.height / stage.clientHeight - view.y) / view.scale;
        const band = flightBand && {top: sceneY(flightBand.top), bottom: sceneY(flightBand.bottom)};
        return {...view, band};
    }
    // Where the travellers are on the screen, now or a few seconds ahead.
    motion.flight = (ahead = 0, name = 'herons') => {
        const {left,right,band,scale,x,y} = flightView();
        const time = elapsed + ahead;
        const lead = name === 'boat' ? boatAt(time, left, right)
            : name === 'butterflies' ? butterflyAt(1, time, left, right, band)
            : leadBird(activeKey, time, left, right, band);
        return {x:(lead.x*scale+x)/motion.width, y:(lead.y*scale+y)/motion.height,
            unit:scale/motion.width};
    };
    // In the landscape every creature rests until the film calls it or the player comes closer.
    // `direction` is the running scene, an empty one between scenes, or null while playing.
    let direction = null;
    const clocks = Object.fromEntries(Object.keys(creatures).map(name => [name, {time: 0, speed: 1}]));
    const summoned = name => !direction || camera.zoom > 1 || direction.name === name;
    // A still fish is part of the painting. A still bird in the sky is not, so it waits outside.
    const presence = name => name === 'swifts' ? clocks.swifts.speed : 1;
    function advanceClocks(dt) {
        for (const [name, clock] of Object.entries(clocks)) {
            const target = Number(summoned(name));
            clock.speed += (target - clock.speed) * (1 - Math.exp(-dt / 1.4));
            if (Math.abs(target - clock.speed) < .004) clock.speed = target;
            clock.time += dt * clock.speed;
        }
    }
    function soundPoint(name, aspect, world, zoom) {
        if (world !== activeKey) return null;
        if (name === 'herons' || name === 'boat' || name === 'butterflies') {
            const point = motion.flight(0, name);
            if (name === 'herons') {
                const spacing = world === 'bamboo' ? 27 : world === 'alpine' ? 36 : 18;
                point.x -= spacing * point.unit;
            }
            return point;
        }
        const point = position(name, aspect, world);
        if (!creatures[name]) return point;
        const [, size, plane] = creatures[name];
        const act = direction?.name === name ? direction.act : undefined;
        const offset = creatureOffset(name, clocks[name].time, insectTime, act);
        point.x += offset.x * size * point.scale / aspect;
        point.y += offset.y * size * point.scale;
        point.depth = plane ? planeScale(plane(aspect <= 2/3), zoom) : 1;
        point.presence = presence(name);
        return point;
    }
    motion.direct = next => {
        direction = next;
        if (quiet.matches || document.hidden) paintMotion();
    };
    // The creatures of a close-up, on its own canvas and from its own still camera.
    motion.paintScene = (canvas, view, scene) => {
        if (canvas.width !== motion.width) canvas.width = motion.width;
        if (canvas.height !== motion.height) canvas.height = motion.height;
        paintView(canvas, view, scene, true);
    };
    // The falls stand on the near bank, and come closer with it.
    function brookPlace(camera) {
        const placed = water?.ready() && water.place();
        const amount = placed ? water.share('bamboo') * water.banks() : 0;
        if (!amount) return null;
        const {zoom, x, y} = camera, near = planeScale('grass', zoom);
        const w = stage.clientWidth, h = stage.clientHeight;
        // Anchor the lip at the lake and fit the third pool above the lower crop.
        const lip = 632, pool = 811;
        const available = h - placed.y - lip * placed.scale;
        const scale = Math.min(placed.scale, Math.max(.1 * placed.scale, available / (pool - lip)));
        const inset = placed.scale - scale;
        return {
            x: ((placed.x + inset * 700) * zoom + x * w - w / 2) * near + w / 2,
            y: ((placed.y + inset * lip) * zoom + y * h - h / 2) * near + h / 2,
            scale: scale * zoom * near, amount,
        };
    }
    function paintMotion() {
        brook?.refresh();
        paintView(motion, camera, direction);
        perchTime = elapsed;
    }
    function paintView(canvas, camera, scene, closeUp = false) {
        const ctx = canvas.getContext('2d');
        const view = flightView();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const falls = closeUp && brookPlace(camera);
        if (falls) brook?.stamp(ctx, falls);
        // The same canvas and animation clock carry every discovery through the fold.
        if (curiosity > 0) {
            const tall = matchMedia(narrowView).matches;
            const width = tall ? 640 : 1680;
            const height = tall ? 1160 : 984;
            const w = view.scale * W * camera.zoom * width / (tall ? W * 1160 / H : width);
            const h = view.scale * H * camera.zoom;
            const placed = water?.place(), lift = placed?.lift ?? 1;
            // Around the bars the creatures belong to the living water, and surface with it.
            const pixels = motion.width / stage.clientWidth;
            const near = lift < 1 && {width: stage.clientWidth, height: stage.clientHeight,
                horizon: placed.horizon, sky: flightBand?.top};
            const resting = near && (name => {
                const spot = restingPlace(activeKey, name, near);
                return spot && {x: spot.x * pixels, y: spot.y * pixels, scale: spot.scale * pixels, alpha: water.presence()};
            });
            if (near) {
                ctx.save();
                ctx.scale(pixels, pixels);
                paintExtras(ctx, activeKey, near, elapsed, insectTime, curiosity * water.presence() * (1 - lift));
                ctx.restore();
            }
            ctx.save();
            ctx.translate((motion.width * camera.zoom - w) / 2 + camera.x * motion.width,
                view.y * camera.zoom + camera.y * motion.height);
            paintLife(ctx, {
                world: activeKey, width: w, height: h, time: name => clocks[name].time, insectTime, tall,
                planes: {banks: planeScale('banks', camera.zoom), grass: planeScale('grass', camera.zoom)},
                alpha: curiosity, shore: water?.banks() ?? 1, lift, resting, presence,
                actor: closeUp ? scene.name : null, act: scene?.act,
            });
            if (scene?.name) {
                ctx.globalAlpha = curiosity;
                paintAct(ctx, {world: activeKey, width: w, height: h, tall, time: elapsed, ...scene, wide: !closeUp});
            }
            ctx.restore();
        }
        ctx.save();
        const scale = view.scale * camera.zoom;
        ctx.setTransform(scale, 0, 0, scale, view.x * camera.zoom + motion.width * camera.x,
            view.y * camera.zoom + motion.height * camera.y);
        if (!closeUp) perch?.paint(elapsed, Math.max(0, elapsed - perchTime), perched(activeKey) ? curiosity : 0);
        wildlife(ctx,activeKey,elapsed,view.left,view.right,view.band,closeUp ? 1 : 1-(water?.presence() ?? 0));
        ctx.restore();
    }
    function tick(time) {
        // The camera repaints wildlife with each view. Keep its flight clock
        // current between those draws without painting the same frame twice.
        const moving = time-lastView < 32;
        if (moving || time-lastFrame >= (camera.zoom > 5 || perch?.hopping() ? 15 : 48)) {
            const dt = Math.max(0,Math.min(.1,(time-lastFrame)/1000));
            elapsed += dt;
            curiosity = Math.max(0, Math.min(1, curiosity + (curious ? dt : -dt) / 1.4));
            advanceClocks(dt);
            insectTime = advanceInsect(dt * clocks.lilies.speed, camera, stage.clientWidth/stage.clientHeight, activeKey);
            lastFrame=time;
            if (!moving) paintMotion();
        }
        animation=requestAnimationFrame(tick);
    }
    function scheduleMotion() {
        cancelAnimationFrame(animation);
        lastFrame=performance.now();
        if (!quiet.matches && !document.hidden && motion) animation=requestAnimationFrame(tick);
        else if (motion) {
            if (quiet.matches) curiosity = Number(curious);
            paintMotion();
        }
    }
    function makePicture(key) {
        const picture = document.createElement('picture');
        const source = document.createElement('source');
        source.media = narrowView;
        source.srcset = './assets/landscapes/' + key + '-tall.webp';
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.src = './assets/landscapes/' + key + '-wide.webp';
        picture.append(source,img);
        return picture;
    }

    let brook = null;
    const water = createWater(stage, {
        tall: () => matchMedia(narrowView).matches,
        changed() {
            lastView = performance.now();
            paintMotion();
            onWater();
        },
        heard: surfHeard,
    });
    if (water) {
        stage.append(water.canvas);
        brook = createBrook(stage, {view: () => brookPlace(camera), tall: () => matchMedia(narrowView).matches});
        if (brook) stage.append(brook.canvas);
    }
    stage.append(motion);
    const resize = new ResizeObserver(() => { sizeCanvas(motion); paintMotion(); });
    resize.observe(stage);
    sizeCanvas(motion);
    paintMotion();
    scheduleMotion();
    document.addEventListener('visibilitychange', scheduleMotion);
    quiet.addEventListener('change', scheduleMotion);

    async function setWorld(key, direction) {
        if (!Object.hasOwn(settings, key) || requestedKey === key) return;
        requestedKey = key;
        let next = makePicture(key);
        const img = next.querySelector('img');
        // Decode before starting the dissolve so the old scene stays visible.
        try {
            await img.decode();
        } catch {
            if (requestedKey !== key) return;
            next = document.createElement('canvas');
            sizeCanvas(next); paintWorldPreview(next,key);
        }
        // Before the first water is ready, the picture does not wait for it.
        const painted = water?.show(key);
        if (water?.ready()) await painted;
        if (requestedKey !== key || key === activeKey) return;
        const previous = landscape;
        landscape = next;
        activeKey = key;
        stage.insertBefore(next,motion);
        if (previous && !quiet.matches) {
            next.classList.add('world-arrival');
            if (direction) next.classList.add('from-' + direction);
            const finish = () => {
                previous.remove();
                next.classList.remove('world-arrival', 'from-left', 'from-right');
            };
            next.addEventListener('animationend',finish,{once:true});
            setTimeout(finish,1600);
        } else previous?.remove();
        paintMotion();
    }

    function setFlightBand(band) {
        flightBand = band;
        paintMotion();
    }

    function setCurious(next) {
        curious = next;
        if (!quiet.matches && !document.hidden) return;
        curiosity = Number(curious);
        paintMotion();
    }

    void water?.show(activeKey);
    return {
        setWorld, setFlightBand, setCurious, soundPoint,
        // The highest bar's visitor stands on the instrument, but lives by this clock.
        visit(next) { perch = next; paintMotion(); },
        startle: () => perch?.startle(),
        // Without living water the picture always shows whole, as it was painted.
        canLookUp: () => Boolean(water?.ready()),
        lookUp(gaze) {
            water?.lookUp(gaze);
            lastView = performance.now();
            paintMotion();
        },
        // The water's horizon while it can carry the instrument, and whether it shows yet.
        outlook() {
            const horizon = water?.horizon(activeKey) ?? null;
            return horizon === null ? null : {horizon, ready: water.ready()};
        },
        waterline: () => water?.line?.() ?? null,
        surfTime: () => water?.tide() ?? 0,
        carry: (...raft) => water?.carry(...raft),
        clock: () => water?.clock() ?? 0,
        rings: () => water?.rings() ?? [],
        ripple: (x, y, pitch) => water?.strike(x, y, pitch) ?? false,
    };
}
