import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';

test('the studio and lockfile show the current package version', async () => {
    const {version} = JSON.parse(await readFile('package.json', 'utf8'));
    const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
    assert.equal(lock.version, version);
    assert.equal(lock.packages[''].version, version);
    const html = await readFile('index.html', 'utf8');
    const label = html.match(/class="brand-version"[^<]*<bdi[^>]*>([^<]+)/)[1];
    assert.equal(label.split('.').length === 2 ? label + '.0' : label, version);
});
