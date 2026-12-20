import {cp, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {bundle, root} from './bundle.mjs';

const output = join(root, 'dist');
const staging = await mkdtemp(join(root, '.dist-'));

try {
    const worker = await bundle(['./src/worlds/valley-worker.js'], {write: false});
    await bundle([
        {in: './src/main.js', out: 'app'},
        {in: './src/styles/app.css', out: 'app'},
    ], {outdir: staging, define: {VALLEY_WORKER: JSON.stringify(worker.outputFiles[0].text)}});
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
    await rm(output, {recursive: true, force: true});
    await rename(staging, output);
} finally {
    await rm(staging, {recursive: true, force: true});
}
