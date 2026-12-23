import {insectClock} from './director.js';
import {paintLife} from './valley-life.js';
import {paintExtras, perched, restingPlace} from './play-life.js';
import {planeScale} from './valley.js';
import {createWater} from './water.js';
import {W, H, settings, viewport, paintWorldPreview, wildlife, leadBird, boatAt, butterflyAt} from './artwork.js';

export function initWorlds(stage, onWater = () => {}) {
    const narrowView = '(max-aspect-ratio: 2/3)';
    let activeKey = 'bamboo', requestedKey = activeKey;
    let landscape = stage.querySelector('picture');
    let flightBand;
    let lastView = -Infinity, lastFrame = 0, elapsed = 0, animation;
    const motion = document.createElement('canvas');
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
    motion.valleyTime = () => elapsed;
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
    function paintMotion() {
        const ctx = motion.getContext('2d');
        const view = flightView();
        ctx.clearRect(0, 0, motion.width, motion.height);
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
                world: activeKey, width: w, height: h, time: elapsed, insectTime, tall,
                planes: {banks: planeScale('banks', camera.zoom), grass: planeScale('grass', camera.zoom)},
                alpha: curiosity, shore: water?.banks() ?? 1, lift, resting,
            });
            ctx.restore();
        }
        ctx.save();
        const scale = view.scale * camera.zoom;
        ctx.setTransform(scale, 0, 0, scale, view.x * camera.zoom + motion.width * camera.x,
            view.y * camera.zoom + motion.height * camera.y);
        perch?.paint(elapsed, Math.max(0, elapsed - perchTime), perched(activeKey) ? curiosity : 0);
        perchTime = elapsed;
        wildlife(ctx,activeKey,elapsed,view.left,view.right,view.band,1-(water?.presence() ?? 0));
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
            insectTime = advanceInsect(dt, camera, stage.clientWidth/stage.clientHeight, activeKey);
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

    const water = createWater(stage, {
        tall: () => matchMedia(narrowView).matches,
        changed() {
            lastView = performance.now();
            paintMotion();
            onWater();
        },
    });
    if (water) stage.append(water.canvas);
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
        setWorld, setFlightBand, setCurious,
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
        carry: raft => water?.carry(raft),
        ripple: (x, y, pitch) => water?.strike(x, y, pitch) ?? false,
    };
}
