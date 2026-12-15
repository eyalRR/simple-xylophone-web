import {readFile, writeFile} from 'node:fs/promises';

const {version} = JSON.parse(await readFile('package.json', 'utf8'));
const page = await readFile('index.html', 'utf8');
const label = /(<small class="brand-version">[^<]*<bdi dir="ltr">)[^<]+(<\/bdi>)/;
if (!label.test(page)) throw new Error('Missing studio version label');
const display = version.replace(/^(\d+\.\d+)\.0$/, '$1');
await writeFile('index.html', page.replace(label, (_, start, end) => start + display + end));
