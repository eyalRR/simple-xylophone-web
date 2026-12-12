import {cp, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {bundle, root} from './bundle.mjs';

const output = join(root, 'dist');
const staging = await mkdtemp(join(root, '.dist-'));

try {
    await bundle([
        {in: './src/main.js', out: 'app'},
        {in: './src/styles/app.css', out: 'app'},
    ], {outdir: staging});
    // HTTP can load source modules. The packaged page uses the classic script for file URLs.
    let entry = await readFile(join(root, 'index.html'), 'utf8');
    for (const [source, bundled] of [
        ['href="./src/styles/app.css"', 'href="./app.css"'],
        ['type="module" src="./src/main.js"', 'defer src="./app.js"'],
    ]) {
        if (!entry.includes(source)) throw new Error('Missing source entry: ' + source);
        entry = entry.replace(source, bundled);
    }
    await writeFile(join(staging, 'index.html'), entry);
    for (const path of ['assets', 'vendor']) {
        await cp(join(root, path), join(staging, path), {recursive: true});
    }
    // Direct file launches cannot fetch the GLB through the browser loader.
    const lakeTextures = {};
    for (const name of ['bamboo-lake.webp', 'bamboo-grove.webp', 'bamboo-bank.glb']) {
        const data = await readFile(join(root, 'assets/landscapes', name));
        const model = name.endsWith('.glb');
        lakeTextures[model ? 'bank' : name.split('.')[0]] =
            'data:' + (model ? 'model/gltf-binary' : 'image/webp') + ';base64,' + data.toString('base64');
    }
    await writeFile(join(staging, 'lake-textures.js'), 'window.lakeTextures = ' + JSON.stringify(lakeTextures) + ';');
    await rm(output, {recursive: true, force: true});
    await rename(staging, output);
} finally {
    await rm(staging, {recursive: true, force: true});
}
