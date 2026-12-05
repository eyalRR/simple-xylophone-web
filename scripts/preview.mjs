import {access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {serve} from './static-server.mjs';

const directory = fileURLToPath(new URL('../dist/', import.meta.url));
await access(new URL('../dist/index.html', import.meta.url));
const server = await serve(directory, {port: Number(process.env.XYLOPHONE_PORT ?? 8765)});
console.log('Xylophone preview at ' + server.url);
