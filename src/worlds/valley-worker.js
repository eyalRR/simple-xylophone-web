import {paintWorldPreview} from './artwork.js';

// Rasterize outside the animation loop and transfer ownership without copying pixels.
self.onmessage = ({data: {width, height, frames, source}}) => {
    function plane(alpha) {
        const canvas = new OffscreenCanvas(width, height);
        canvas.getContext('2d', {alpha, willReadFrequently: true});
        return canvas;
    }
    const layers = {lake: plane(false)};
    paintWorldPreview(layers.lake, 'bamboo', name => {
        layers[name] = plane(true);
        return layers[name];
    }, frames ? {source, frame: name => frames[name], omitPaper:true} : undefined);
    const planes = {};
    for (const [name, canvas] of Object.entries(layers)) planes[name] = canvas.transferToImageBitmap();
    self.postMessage(planes, Object.values(planes));
};
