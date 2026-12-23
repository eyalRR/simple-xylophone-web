import {paintWorldPreview} from './artwork.js';

// Rasterize outside the animation loop and transfer ownership without copying pixels.
self.onmessage = ({data: {world, width, height, frames, source, water, id}}) => {
    function plane(alpha) {
        const canvas = new OffscreenCanvas(width, height);
        canvas.getContext('2d', {alpha, willReadFrequently: true});
        return canvas;
    }
    if (water) {
        // Living water needs the open lake and everything standing in front of it.
        const lake = plane(false), bank = plane(true), grain = plane(true);
        paintWorldPreview(lake, water, name => name === 'paper' ? grain : bank);
        lake.getContext('2d').drawImage(grain, 0, 0);
        const near = bank.getContext('2d');
        near.globalCompositeOperation = 'source-atop';
        near.drawImage(grain, 0, 0);
        // A small map of the land, so a finger on the grass does not ring like water.
        const map = new OffscreenCanvas(96, 96).getContext('2d');
        map.drawImage(bank, 0, 0, 96, 96);
        const land = map.getImageData(0, 0, 96, 96).data.filter((_, i) => i % 4 === 3);
        const images = {id, land, lake: lake.transferToImageBitmap(), bank: bank.transferToImageBitmap()};
        self.postMessage(images, [images.lake, images.bank]);
        return;
    }
    const layers = {lake: plane(false)};
    paintWorldPreview(layers.lake, world, name => {
        layers[name] = plane(true);
        return layers[name];
    }, frames ? {source, frame: name => frames[name], omitPaper:true} : undefined);
    const planes = {};
    for (const [name, canvas] of Object.entries(layers)) planes[name] = canvas.transferToImageBitmap();
    self.postMessage(planes, Object.values(planes));
};
