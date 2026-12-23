import {brookCourse, paintBrookBanks} from './brook-art.js';
import {fragment, vertex} from './brook-shader.js';
import {link, upload} from './gl.js';

const FRAME = 30;

// The falls on the near bank of the bamboo valley. `view` gives the painting's place on the
// screen in CSS pixels, {x, y, scale, amount}, or null while the bank is out of sight.
export function createBrook(stage, {view, tall: isTall}) {
    const canvas = document.createElement('canvas');
    canvas.className = 'brook';
    canvas.hidden = true;
    const gl = canvas.getContext('webgl2', {antialias: false, depth: false, failIfMajorPerformanceCaveat: true});
    let at = gl && link(gl, vertex, fragment);
    if (!at) return null;

    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    const pictures = {wide: null, shot: null};
    let time = 3, last = 0, frame, sharpen;

    const ratio = () => Math.min(devicePixelRatio || 1, 2);
    function release(name) {
        for (const map of pictures[name]?.maps ?? []) gl.deleteTexture(map);
        pictures[name] = null;
    }
    // The part of the banks that a view shows, or null when it shows none.
    function visible({x, y, scale}, area) {
        const left = Math.max(area.x, -x / scale), right = Math.min(area.x + area.w, (stage.clientWidth - x) / scale);
        const top = Math.max(area.y, -y / scale), bottom = Math.min(area.y + area.h, (stage.clientHeight - y) / scale);
        return right > left && bottom > top ? {x: left, y: top, w: right - left, h: bottom - top} : null;
    }
    function prepare(name, place, tall) {
        const {area} = brookCourse(tall);
        // From afar the whole bank is painted once. Up close only what is seen, as sharp as the screen.
        const whole = place.scale * ratio() * area.w <= 2048;
        const part = whole ? area : visible(place, area);
        if (!part) return;
        const width = Math.max(2, Math.round(part.w * place.scale * ratio()));
        const height = Math.max(2, Math.round(part.h * place.scale * ratio()));
        const {under, over} = paintBrookBanks(tall, part, width, height);
        release(name);
        pictures[name] = {tall, scale: place.scale, part, maps: [under, over].map(image => upload(gl, image)),
            x: place.x, y: place.y, whole};
    }

    function draw(name, place) {
        const picture = pictures[name], pixels = ratio();
        const width = Math.round(stage.clientWidth * pixels), height = Math.round(stage.clientHeight * pixels);
        if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, {width, height});
        gl.viewport(0, 0, width, height);
        gl.disable(gl.SCISSOR_TEST);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const {area, steps, course} = brookCourse(picture.tall), part = visible(place, area);
        if (!part) return false;
        const scale = place.scale * pixels, x = place.x * pixels, y = place.y * pixels;
        const left = Math.floor(x + part.x * scale), bottom = Math.floor(height - y - (part.y + part.h) * scale);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(left, bottom, Math.ceil(part.w * scale) + 1, Math.ceil(part.h * scale) + 1);
        picture.maps.forEach((map, i) => {
            gl.activeTexture(gl.TEXTURE0 + i);
            gl.bindTexture(gl.TEXTURE_2D, map);
        });
        gl.uniform1i(at.under, 0);
        gl.uniform1i(at.over, 1);
        gl.uniform3f(at.view, x, y, scale);
        gl.uniform4f(at.art, picture.part.x, picture.part.y, picture.part.w, picture.part.h);
        gl.uniform3fv(at.course, course.flat());
        gl.uniform4fv(at.steps, steps.flatMap(step => [step.lip, step.foot, step.x, step.w]));
        gl.uniform1f(at.height, height);
        gl.uniform1f(at.time, time);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return true;
    }

    function show() {
        const place = view();
        canvas.hidden = !place || place.amount <= 0 || gl.isContextLost();
        if (canvas.hidden) return false;
        canvas.style.opacity = String(place.amount);
        const picture = pictures.wide, tall = isTall();
        if (!picture || picture.tall !== tall) prepare('wide', place, tall);
        else if (Math.abs(picture.scale / place.scale - 1) > .01 || (!picture.whole && (picture.x !== place.x || picture.y !== place.y))) {
            // Repaint once the camera rests, not on the way.
            const wanted = [place.x, place.y, place.scale].join();
            if (sharpen?.wanted !== wanted) {
                clearTimeout(sharpen?.timer);
                sharpen = {wanted, timer: setTimeout(() => {
                    const now = view();
                    if (!now || gl.isContextLost()) return;
                    prepare('wide', now, isTall());
                    refresh();
                }, 160)};
            }
        }
        if (pictures.wide) draw('wide', place);
        return true;
    }

    function tick(now) {
        frame = requestAnimationFrame(tick);
        if (now - last < 1000 / FRAME - 4) return;
        time += Math.min(.1, (now - last) / 1000);
        last = now;
        if (!show()) stop();
    }
    function stop() {
        cancelAnimationFrame(frame);
        frame = 0;
    }
    // Call after anything that moves the painting. The water then keeps itself running.
    function refresh() {
        if (frame) return;
        if (!show() || quiet.matches || document.hidden) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
    }
    for (const [target, type] of [[document, 'visibilitychange'], [quiet, 'change']]) {
        target.addEventListener(type, () => { stop(); refresh(); });
    }
    canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        stop();
        canvas.hidden = true;
        pictures.wide = pictures.shot = null;
    });
    canvas.addEventListener('webglcontextrestored', () => {
        at = link(gl, vertex, fragment);
        if (at) refresh();
    });

    return {
        canvas, refresh,
        // Paints the falls into a close-up with its own camera, and returns to the wide view.
        stamp(ctx, place) {
            if (gl.isContextLost() || !visible(place, brookCourse(isTall()).area)) return;
            const known = pictures.shot;
            if (known?.tall !== isTall() || known.x !== place.x || known.y !== place.y || known.scale !== place.scale) {
                prepare('shot', place, isTall());
            }
            if (!pictures.shot || !draw('shot', place)) return;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = place.amount;
            ctx.drawImage(canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.restore();
            if (!canvas.hidden) show();
        },
    };
}
