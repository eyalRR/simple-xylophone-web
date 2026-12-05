import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {bundle, root} from './bundle.mjs';

const output = process.argv[2] ? resolve(process.argv[2]) : join(root, 'assets', 'landscapes');
await mkdir(output, {recursive: true});
const artwork = await bundle(['./src/worlds/artwork.js'], {globalName: 'XylophoneArt', write: false});
const browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL || undefined});
const formats = [
    {name: 'wide', width: 1680, height: 984, quality: .88},
    {name: 'tall', width: 640, height: 1160, quality: .88},
    {name: 'small', width: 256, height: 160, quality: .79},
];

try {
    const page = await browser.newPage();
    await page.addScriptTag({content: artwork.outputFiles[0].text});
    for (const world of ['bamboo', 'sunset', 'alpine', 'sakura']) {
        for (const format of formats) {
            const data = await page.evaluate(({world, width, height, quality}) => {
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                window.XylophoneArt.paintWorldPreview(canvas, world);
                return canvas.toDataURL('image/webp', quality);
            }, {world, ...format});
            if (!data.startsWith('data:image/webp;base64,')) throw new Error('WebP generation failed');
            await writeFile(join(output, world + '-' + format.name + '.webp'), Buffer.from(data.split(',')[1], 'base64'));
        }
    }
} finally {
    await browser.close();
}
