import {readFile} from 'node:fs/promises';
import {dirname, extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

export const root = fileURLToPath(new URL('../', import.meta.url));

export function bundle(entries, options = {}) {
    return build({
        absWorkingDir: root,
        entryPoints: entries,
        bundle: true,
        format: 'iife',
        minify: true,
        ...options,
        plugins: [{
            name: 'local-source',
            setup(builder) {
                // Browser libraries ship separately. Resolve relative source files through Node,
                // including in workspaces where parent directories cannot be enumerated.
                builder.onResolve({filter: /^\./}, ({path, importer}) => ({
                    path: resolve(importer ? dirname(importer) : root, path),
                    namespace: 'source',
                }));
                builder.onLoad({filter: /\.(js|css)$/, namespace: 'source'}, async ({path}) => ({
                    contents: await readFile(path, 'utf8'),
                    loader: extname(path).slice(1),
                }));
            },
        }],
    });
}
