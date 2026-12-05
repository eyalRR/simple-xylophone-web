import {cp, mkdtemp, rename, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {bundle, root} from './bundle.mjs';

const output = join(root, 'dist');
const staging = await mkdtemp(join(root, '.dist-'));

try {
    await bundle([
        {in: './src/main.js', out: 'app'},
        {in: './src/styles/app.css', out: 'app'},
    ], {outdir: staging});
    for (const path of ['index.html', 'assets', 'vendor']) {
        await cp(join(root, path), join(staging, path), {recursive: true});
    }
    await rm(output, {recursive: true, force: true});
    await rename(staging, output);
} finally {
    await rm(staging, {recursive: true, force: true});
}
