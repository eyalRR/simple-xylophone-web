// A crop contains independent depth planes. Reproject each from the exact
// frame used by the painter so a pinch never drags one shore over another.
export function cropPlacement(from, to, width, height) {
    const scale = to.width / from.width;
    const x = to.x - from.x * scale, y = to.y - from.y * scale;
    return {x, y, width: width * scale, height: height * scale};
}

function release(crop) {
    if (crop) for (const layer of Object.values(crop.planes)) layer.close();
}

export function movingDetail(canvas, world, worker, failed) {
    const ctx = canvas.getContext('2d', {alpha:false});
    let current, pending, crop, retreating = false, settle;
    function paint() {
        if (!current) return;
        const {frames, w, h, paper, source, zoom} = current;
        let need = !crop;
        let opacity = 0;
        if (crop) {
            const placements = [];
            let margin = Infinity;
            for (const [name,image] of Object.entries(crop.planes)) {
                const rect = cropPlacement(crop.frames[name], frames[name], image.width, image.height);
                const {x,y,width,height} = rect;
                placements.push({image,...rect});
                margin = Math.min(margin,-x/w,-y/h,(width+x-w)/w,(height+y-h)/h);
            }
            const ratio = zoom / crop.zoom;
            need = margin < (crop.wide ? .28 : .125) || ratio > 1.12 ||
                ratio < (crop.wide ? .82 : .9) || (crop.wide && !retreating);
            // Blend back to the complete painting before the crop runs out.
            opacity = Math.max(0,Math.min(1,margin/.08,(zoom-1)*2,(1.6-ratio)*3));
            if (opacity > 0) {
                if (canvas.width !== w) canvas.width = w;
                if (canvas.height !== h) canvas.height = h;
                for (const {image,x,y,width,height} of placements) ctx.drawImage(image,x,y,width,height);
                ctx.drawImage(paper,0,0,w,h);
            }
        }
        const value = String(opacity);
        if (canvas.style.opacity !== value) {
            // Ease in newly available detail. Never hold a stale crop onscreen.
            canvas.style.transition = opacity > Number(canvas.style.opacity) ? 'opacity .16s ease-out' : 'none';
            canvas.style.opacity = value;
        }
        if (!pending && need && zoom > 1.05) {
            // Limit memory and allow only one in-flight job, even on a fast pinch.
            // On a pullback more of the painting enters every frame. Spend
            // the same pixel budget on a wider crop, then resolve at rest.
            const pad = retreating ? .48 : .18;
            const span = 1+2*pad;
            const scale = Math.min(1,Math.sqrt(2300000/(w*h)),2880/Math.max(w,h))*1.36/span;
            const width = Math.ceil(w*scale*span), height = Math.ceil(h*scale*span);
            const padded = {};
            for (const [name,frame] of Object.entries(frames)) {
                padded[name] = {x:(frame.x+pad*w)*scale,y:(frame.y+pad*h)*scale,
                    width:frame.width*scale,height:frame.height*scale};
            }
            pending = {frames:padded,zoom,source,w,h,wide:retreating};
            worker.postMessage({world,width,height,frames:padded,source});
        }
    }
    worker.onmessage = ({data:planes}) => {
        const next = {...pending,planes};
        pending = null;
        if (!current || next.source.width !== current.source.width || next.w !== current.w || next.h !== current.h) {
            release(next);
        } else {
            release(crop);
            crop = next;
        }
        paint();
    };
    function clear() {
        clearTimeout(settle);
        retreating = false;
        current = null;
        release(crop);
        crop = null;
        canvas.style.transition = 'none';
        canvas.style.opacity = '0';
    }
    function dispose() {
        clear();
        worker.terminate();
    }
    worker.onerror = () => { dispose(); failed(); };
    return {
        update(next) {
            if (current && (current.source.width !== next.source.width || current.w !== next.w || current.h !== next.h)) clear();
            if (current && next.zoom < current.zoom * .998) {
                retreating = true;
                clearTimeout(settle);
                settle = setTimeout(() => {
                    retreating = false;
                    paint();
                }, 180);
            }
            current = next;
            paint();
        },
        clear, dispose,
    };
}
