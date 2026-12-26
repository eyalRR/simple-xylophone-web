import assert from 'node:assert/strict';
import {after, before, test as register} from 'node:test';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {serve} from '../../scripts/static-server.mjs';
import {run} from '../../src/worlds/surf-data.js';

// TEST_PART=2/5 takes every fifth test, from the second on, so that machines can share the suite.
const [part, parts] = (process.env.TEST_PART || '1/1').split('/').map(Number);
let listed = 0;
const test = (...args) => { if (listed++ % parts === part - 1) register(...args); };

const dateCases = [
    ['2026-09-13', 'שנה טובה'], ['2026-09-21', null], ['2026-09-29', 'שלומית בונה סוכה'],
    ['2026-12-06', 'מעוז צור'], ['2026-12-31', 'Auld Lang Syne'],
    ['2027-01-23', 'השקדייה פורחת'], ['2027-03-23', 'אני פורים'], ['2027-04-19', null],
    ['2027-04-20', 'דיינו', 'בעוד יומיים'], ['2027-04-21', 'דיינו', 'מחר'],
    ['2027-04-26', 'דיינו'], ['2027-05-12', 'התקווה'], ['2027-06-11', 'סלינו על כתפינו'],
];
const ordinaryDay = '2027-04-19';
const prefix = 'xylophone:take:v1:';
let browser, server, sourceServer;

before(async () => {
    server = await serve('dist', {prefix: '/xylophone/'});
    sourceServer = await serve('.', {prefix: '/xylophone/'});
    browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        args: ['--disable-webgl'],
    });
});
after(async () => {
    await browser?.close();
    await server?.close();
    await sourceServer?.close();
});

// CI rasterizes WebGL on shared CPU runners. Allow Playwright's usual 30s
// for frame-dependent actions there, leaving normal browser checks at 12s.
function softwareView(browserInstance) {
    return {browserInstance, timeout: process.env.CI ? 30_000 : 12_000};
}

async function inStudio(day, check, {url = server.url, zone = 'Asia/Jerusalem', viewport = {width: 390, height: 844}, setup, browserInstance = browser, touch = false, timeout = 12_000} = {}) {
    const context = await browserInstance.newContext({timezoneId: zone, viewport, hasTouch: touch, isMobile: touch});
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(timeout);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
        await page.clock.setFixedTime(new Date(day.includes('T') ? day : day + 'T12:00:00Z'));
        if (setup) await setup(page);
        await page.goto(url, {waitUntil: 'load'});
        await check(page);
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

for (const [day, title, label = 'היום'] of dateCases) {
    test('welcome on ' + day, () => inStudio(day, async page => {
        assert.equal(await page.locator('.compact-bar:visible').count(), 25);
        assert.equal(await page.locator('#holiday-dialog').isVisible(), false);
        assert.equal(await page.locator('#holiday-player').isVisible(), Boolean(title));
        if (title) await page.locator('#holiday-picker').click();
        const choices = page.locator('#holiday-song-list label');
        assert.equal(await choices.count(), title ? 2 : 0);
        if (title) {
            assert((await choices.allTextContents()).some(text => text.includes(title)));
            assert((await page.locator('#holiday-intro').textContent()).startsWith(label));
        }
    }));
}

test('welcome follows Jerusalem midnight in a different browser timezone', () =>
    inStudio('2027-04-19T21:30:00Z', async page => {
        await page.locator('#holiday-picker').click();
        assert.match(await page.locator('#holiday-intro').textContent(), /^בעוד יומיים/);
    }, {zone: 'America/Los_Angeles'}));

async function curious(page) {
    await page.addInitScript(() => localStorage.setItem('bamboo.curious', 'on'));
}

// Living water declines software rendering. Allow it here, and keep a log of its waves.
async function livingWater(page) {
    await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, options) {
            if (!options?.failIfMajorPerformanceCaveat) return getContext.call(this, type, options);
            const gl = getContext.call(this, type, {...options, failIfMajorPerformanceCaveat: false});
            const names = new Map(), locate = gl.getUniformLocation, set = gl.uniform4fv, one = gl.uniform1f, many = gl.uniform1fv;
            window.testWater = {waves: 0, latest: 0, banks: 0};
            gl.getUniformLocation = function (program, name) {
                const location = locate.call(this, program, name);
                names.set(location, name);
                return location;
            };
            gl.uniform4fv = function (location, values) {
                if (names.get(location) === 'strikes') {
                    const starts = values.filter((v, i) => i % 4 === 2 && v < 1e5);
                    window.testWater.waves = starts.length;
                    window.testWater.latest = Math.max(window.testWater.latest, ...starts);
                }
                return set.call(this, location, values);
            };
            gl.uniform1f = function (location, value) {
                if (['banks', 'night', 'sea'].includes(names.get(location))) window.testWater[names.get(location)] = value;
                return one.call(this, location, value);
            };
            gl.uniform1fv = function (location, values) {
                if (names.get(location) === 'sand[0]' || names.get(location) === 'sand') {
                    // A slow machine keeps a frame on the screen for long, so note what was heard as it was drawn.
                    window.testWater.sand = [...values];
                    window.testWater.delay = window.testContext?.outputLatency || 0;
                    window.testWater.heard = window.testTrack?.currentTime - window.testWater.delay;
                    window.testWater.frames = (window.testWater.frames ?? 0) + 1;
                }
                return many.call(this, location, values);
            };
            return gl;
        };
    });
}

function withoutLivingWater(page) {
    return page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, options) {
            return options?.failIfMajorPerformanceCaveat ? null : getContext.call(this, type, options);
        };
    });
}

async function trackAudio(page) {
    await page.addInitScript(() => {
        const outputs = new Map();
        const buffers = new Map();
        const connect = AudioNode.prototype.connect;
        const start = AudioBufferSourceNode.prototype.start;
        window.testStrikes = [];
        AudioNode.prototype.connect = function (next, ...args) {
            if (next instanceof AudioNode) outputs.set(this, next);
            return connect.call(this, next, ...args);
        };
        AudioBufferSourceNode.prototype.start = function (...args) {
            if (!buffers.has(this.buffer)) buffers.set(this.buffer, buffers.size);
            const nodes = [];
            for (let node = outputs.get(this); node && nodes.length < 4; node = outputs.get(node)) nodes.push(node);
            window.testStrikes.push({buffer: buffers.get(this.buffer), nodes, at: args[0], context: this.context, time: performance.now()});
            return start.apply(this, args);
        };
    });
}

test('holiday countdown, pause/resume, live timbre and same-holiday selection', () =>
    inStudio('2026-12-06', async page => {
        const picker = page.locator('#holiday-dialog');
        await page.locator('#holiday-picker').click();
        await picker.locator('label').first().click();
        await picker.locator('[value=play]').click();
        const count = page.locator('#holiday-countdown');
        assert.equal((await count.textContent()).trim(), '3');
        const originalTitle = await page.locator('#holiday-status').textContent();
        await page.locator('#holiday-play').click();
        await count.waitFor({state: 'hidden'});
        assert.equal(await page.evaluate(() => window.testStrikes.length), 0);
        await page.locator('#holiday-play').click();
        await page.waitForFunction(() => window.testStrikes.length >= 2);
        const gains = () => page.evaluate(() => window.testStrikes.slice(0, 2).map(strike =>
            strike.nodes.filter(node => node instanceof GainNode)[1].gain.value));
        assert.deepEqual(await gains(), [1, 0]);
        await page.locator('#btn-instrument').click();
        await page.waitForFunction(() => window.testStrikes.slice(0, 2).every((strike, index) => {
            const lane = strike.nodes.filter(node => node instanceof GainNode)[1];
            return Math.abs(lane.gain.value - index) < .05;
        }));
        await page.locator('#holiday-picker').click();
        assert.equal(await picker.locator('label').count(), 2);
        await picker.locator('label').last().click();
        await picker.locator('[value=play]').click();
        assert.notEqual(await page.locator('#holiday-status').textContent(), originalTitle);
    }, {setup: trackAudio}));

test('physical keys play and record all pitches in English and Hebrew layouts', () =>
    inStudio(ordinaryDay, async page => {
        await page.locator('#record-toggle').click();
        const keys = Array.from("asdfghjkl;'zxcvwetyuop123");
        const pitches = 'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6 C#4 D#4 F#4 G#4 A#4 C#5 D#5 F#5 G#5 A#5'.split(' ');
        for (const key of keys) await page.keyboard.press(key);
        const cdp = await page.context().newCDPSession(page);
        const hebrew = Array.from("שדגכעיחלךף,זסבה'קאטוןםפ123");
        for (const [index, key] of keys.entries()) {
            const code = {"'": 'Quote', ';': 'Semicolon'}[key] ??
                (/\d/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase());
            for (const type of ['keyDown', 'keyUp']) {
                await cdp.send('Input.dispatchKeyEvent', {type, key: hebrew[index], code});
            }
        }
        await page.locator('#record-toggle').click();
        const {recorded, strikes} = await page.evaluate(prefix => {
            const key = Object.keys(localStorage).find(key => key.startsWith(prefix));
            return {recorded: JSON.parse(localStorage.getItem(key)).notes.map(note => note[1]),
                strikes: window.testStrikes.length};
        }, prefix);
        assert.deepEqual(recorded, [...pitches, ...pitches]);
        assert.equal(strikes, 50);
    }, {setup: trackAudio}));

test('recording and holiday playback hand off the transport in both directions', () =>
    inStudio('2026-12-06', async page => {
        await page.locator('#record-toggle').click();
        await page.keyboard.press('a');

        await page.locator('#holiday-play').click();
        await page.locator('#holiday-countdown').waitFor({state: 'visible'});
        const stored = await page.evaluate(prefix => Object.keys(localStorage).some(key => key.startsWith(prefix)), prefix);
        assert.equal(stored, true);

        await page.locator('#record-toggle').click();
        await page.locator('#holiday-countdown').waitFor({state: 'hidden'});
        assert.equal(await page.locator('#holiday-play').getAttribute('data-state'), 'idle');
        assert.equal(await page.locator('#record-toggle').getAttribute('data-mode'), 'capturing');
    }));

test('the landscape picker shows the melody without an entry button', async () => {
    for (const viewport of [{width: 390, height: 844}, {width: 1280, height: 800}]) {
        await inStudio(ordinaryDay, async page => {
            const mobile = viewport.width < 760;
            if (mobile) await page.locator('#world-picker').click();
            const hint = page.locator('.studio-worlds #calm-hint');
            assert(await hint.isVisible());
            const bounds = await hint.boundingBox();
            assert(bounds.width <= 230 && bounds.height <= 52);
            assert(await hint.locator('strong').isVisible());
            // Check rendered coordinates. DOM order alone cannot catch a bidi reversal.
            for (const selector of ['strong span', '.stars path']) {
                const xs = await hint.locator(selector).evaluateAll(nodes =>
                    nodes.map(node => node.getBoundingClientRect().left));
                assert.equal(xs.length, 4);
                assert(xs.every((x, i) => !i || x > xs[i - 1]), selector + ' must read left to right');
            }
            assert(!await hint.locator('bdi').isVisible());
            if (mobile) {
                assert(await hint.locator('.hint-touch').isVisible());
                assert(!await hint.locator('.computer-keys').isVisible());
            } else {
                await page.locator('#btn-labels').click();
                assert(await hint.locator('bdi').isVisible());
                assert(!await hint.locator('strong').isVisible());
            }
            assert.equal(await hint.locator('strong').textContent(), 'דו · סול · מי · דו');
            assert.equal(await hint.locator('bdi').textContent(), 'C4 G4 E4 C4');
            assert.match(await hint.locator('.computer-keys').textContent(), /במקלדת המחשב/);
            const keys = await hint.locator('kbd').textContent();
            assert.equal(keys, 'A G D A');
            assert.equal(await page.locator('.studio-worlds button').count(), 4);
            if (mobile) await page.keyboard.press('Escape');
            for (const key of keys.split(' ')) await page.keyboard.press(key.toLowerCase());
            assert(await page.locator('#calm-exit').isVisible());
        }, {viewport, touch: viewport.width < 760});
    }
});

test('the four stars track separate live strikes and clear on mistakes and timeout', () =>
    inStudio(ordinaryDay, async page => {
        const stars = page.locator('#calm-hint .stars .lit');
        const mobile = page.locator('#world-picker .stars .lit');
        await page.keyboard.press('a');
        assert.equal(await mobile.count(), 1);
        await page.keyboard.press('s');
        assert.equal(await stars.count(), 0);
        await page.keyboard.press('a');
        await page.clock.fastForward(5100);
        assert.equal(await stars.count(), 0);
        for (const [index, key] of [...'agda'].entries()) {
            await page.keyboard.press(key);
            assert.equal(await stars.count(), index + 1);
        }
        await page.keyboard.press('Escape');
        assert.equal(await mobile.count(), 0);
    }));

test('calm shortcut, sound restoration and recording guard', () =>
    inStudio(ordinaryDay, async page => {
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#calm-exit').waitFor({state: 'visible'});
        // The landscape sound comes up with calm mode and goes back to the player's choice on exit.
        assert.equal(await page.locator('#calm-sound').getAttribute('aria-pressed'), 'true');
        await page.locator('#calm-sound').click();
        assert.equal(await page.locator('#calm-sound').getAttribute('aria-pressed'), 'false');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#btn-ambience').getAttribute('aria-pressed'), 'false');
        await page.locator('#record-toggle').click();
        for (const key of 'agda') await page.keyboard.press(key);
        assert.equal(await page.locator('#calm').isVisible(), false);
        assert.equal(await page.locator('#calm-enter, #calm details').count(), 0);
        assert.equal(await page.locator('#calm-sound svg').count(), 1);
    }));

test('the bamboo overview keeps its original picture and wildlife canvas across the fold', () =>
    inStudio(ordinaryDay, async page => {
        const stage = page.locator('#world-stage');
        const initial = await stage.evaluateHandle(node => [...node.children]);
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#instrument-area.departed').waitFor({state: 'attached'});
        const sameLayers = () => stage.evaluate((node, layers) =>
            node.children.length === layers.length && layers.every((item, i) => item === node.children[i]), initial);
        assert(await sameLayers());
        assert.equal(await page.locator('.calm-switch.awake').count(), 0);
        await page.keyboard.press('=');
        await page.locator('#calm-overview').waitFor();
        await page.waitForFunction(() => document.querySelectorAll('#world-stage canvas').length === 3);
        await page.keyboard.press('Home');
        await page.waitForFunction(() => document.querySelectorAll('#world-stage canvas').length === 1);
        assert(await sameLayers());
    }, {setup: async page => { await curious(page); await page.emulateMedia({reducedMotion: 'reduce'}); }}));

test('calm keeps the valley still, and curious brings the camera and the creatures', () =>
    inStudio(ordinaryDay, async page => {
        const choice = name => page.locator('.calm-switch .calm-mode [data-mode=' + name + ']');
        const canvases = () => page.locator('#world-stage canvas').count();
        const painted = () => page.locator('#world-stage canvas').last().evaluate(canvas => {
            // The lilies' corner holds only faint glints until the creatures arrive.
            const {width, height} = canvas;
            const data = canvas.getContext('2d').getImageData(width * .36, height * .66, width * .14, height * .05).data;
            return data.reduce((sum, value, i) => sum + (i % 4 === 3 && value > 150), 0);
        });
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#instrument-area.departed').waitFor({state: 'attached'});
        assert.equal(await choice('calm').getAttribute('aria-checked'), 'true');
        await page.keyboard.press('=');
        await page.waitForTimeout(150);
        assert.equal(await canvases(), 1, 'calm has no camera');
        assert.equal(await page.locator('#calm-camera').isVisible(), false);
        assert.equal(await painted(), 0);
        await page.mouse.move(200, 500);
        await choice('curious').click();
        assert.equal(await choice('curious').getAttribute('aria-checked'), 'true');
        assert(await painted() > 0);
        await page.keyboard.press('=');
        await page.locator('#calm-overview').waitFor();
        // The arrows choose a mode while the control has focus, without changing the landscape.
        await choice('curious').press('ArrowRight');
        assert.equal(await choice('calm').getAttribute('aria-checked'), 'true');
        assert.equal(await page.locator('.studio-worlds .env-btn.active').getAttribute('data-env'), 'bamboo');
        await page.waitForFunction(() => document.querySelectorAll('#world-stage canvas').length === 1);
        assert.equal(await painted(), 0);
        await choice('calm').press('ArrowRight');
        await page.locator('#calm-exit').focus();
        await page.keyboard.press('ArrowLeft');
        assert.equal(await page.locator('.studio-worlds .env-btn.active').getAttribute('data-env'), 'sunset');
        assert.equal(await choice('curious').getAttribute('aria-checked'), 'true', 'one choice for every landscape');
        await page.reload();
        for (const key of 'agda') await page.keyboard.press(key);
        assert.equal(await choice('curious').getAttribute('aria-checked'), 'true', 'the choice is remembered');
    }, {viewport: {width: 1280, height: 720}, setup: page => page.emulateMedia({reducedMotion: 'reduce'})}));

test('a touch beside the bars offers calm and curious without playing a note', () =>
    inStudio(ordinaryDay, async page => {
        const group = page.locator('.play-mode');
        const clear = async () => page.touchscreen.tap(...await page.evaluate(() => {
            const {bottom} = document.querySelector('.studio-chrome').getBoundingClientRect();
            return [30, bottom + 8];
        }));
        const hidden = () => page.waitForFunction(() => getComputedStyle(document.querySelector('.play-mode')).opacity === '0');
        await page.locator('#record-toggle').tap();
        assert.equal(await group.evaluate(node => getComputedStyle(node).pointerEvents), 'none');
        await clear();
        assert.equal(await group.evaluate(node => node.classList.contains('awake')), true);
        await group.locator('[data-mode=curious]').tap();
        // The tapped button keeps the focus, and still makes way for the water.
        await hidden();
        await page.keyboard.press('a');
        await page.locator('#record-toggle').tap();
        assert.deepEqual(await page.evaluate(prefix => {
            const key = Object.keys(localStorage).find(item => item.startsWith(prefix));
            return JSON.parse(localStorage.getItem(key)).notes.map(note => note[1]);
        }, prefix), ['C4']);
        assert.equal(await page.evaluate(() => localStorage.getItem('bamboo.curious')), 'on');
        await hidden();
        // The landscape opens in the same mode, and the choice made there comes back.
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#calm.arrived').waitFor({state: 'attached'});
        const inside = page.locator('.calm-switch .calm-mode');
        assert.equal(await inside.locator('[data-mode=curious]').getAttribute('aria-checked'), 'true');
        await page.touchscreen.tap(200, 300);
        await inside.locator('[data-mode=calm]').tap();
        await page.mouse.move(200, 300);
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.calm-switch .calm-mode')).opacity === '0');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.getElementById('instrument-area').inert);
        assert.equal(await group.locator('[data-mode=calm]').getAttribute('aria-checked'), 'true');
        // The keyboard reaches it too.
        await group.locator('[data-mode=calm]').focus();
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.play-mode')).opacity === '1');
    }, {touch: true, timeout: 20000}));

test('a tapped creature is visited, and calm glides back out', () =>
    inStudio(ordinaryDay, async page => {
        await page.evaluate(() => {
            window.views = [];
            document.querySelector('#world-stage canvas').addEventListener('valleyview', e => views.push(e.detail));
        });
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#instrument-area.departed').waitFor({state: 'attached'});
        await page.touchscreen.tap(...await page.evaluate(() => {
            // The lilies in the tall painting.
            const scale = Math.max(innerWidth / 640, innerHeight / 1160);
            return [innerWidth / 2 + (276 - 320) * scale, innerHeight / 2 + (786 - 580) * scale];
        }));
        await page.waitForFunction(() => views.at(-1)?.zoom > 3);
        await page.locator('.calm-switch .calm-mode [data-mode=calm]').evaluate(node => node.click());
        await page.waitForFunction(() => views.at(-1).zoom === 1 && document.querySelectorAll('#world-stage canvas').length === 1);
        const out = await page.evaluate(() => views.slice(views.findLastIndex((v, i) => i && v.zoom > views[i-1].zoom)).map(v => v.zoom));
        assert(out.length > 8, 'the way back is a glide');
        // Touching the scene on the way out ends the glide at once.
        await page.touchscreen.tap(200, 300);
        await page.locator('.calm-switch .calm-mode [data-mode=curious]').click();
        await page.keyboard.press('=');
        await page.locator('#calm-overview').waitFor();
        await page.locator('.calm-switch .calm-mode [data-mode=calm]').evaluate(node => node.click());
        await page.touchscreen.tap(200, 300);
        await page.waitForFunction(() => views.at(-1).zoom === 1);
    }, {touch: true, timeout: 20000, setup: curious}));

test('a tapped landmark or traveller is visited in every landscape, and stays sharp', () =>
    inStudio(ordinaryDay, async page => {
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#instrument-area.departed').waitFor({state: 'attached'});
        const views = await page.evaluateHandle(() => {
            const views = [];
            document.getElementById('world-stage').addEventListener('valleyview', e => views.push(e.detail), true);
            return views;
        });
        // The lighthouse, the cabin and the bridge in the wide paintings.
        for (const [world, x, y] of [['sunset', 1331, 386], ['alpine', 597, 474], ['sakura', 650, 478]]) {
            await page.keyboard.press('ArrowLeft');
            await page.waitForFunction(world => document.querySelector('#world-stage img')?.currentSrc.includes(world) &&
                document.querySelectorAll('#world-stage picture').length === 1, world);
            await page.mouse.click(...await page.evaluate(([x, y]) => {
                const scale = Math.max(innerWidth / 1680, innerHeight / 984);
                return [innerWidth / 2 + (x - 840) * scale, innerHeight / 2 + (y - 492) * scale];
            }, [x, y]));
            await page.waitForFunction(views => views.at(-1)?.zoom > 3, views);
            // The painted detail covers the enlarged planes once it is ready.
            await page.waitForFunction(() => document.querySelectorAll('#world-stage > canvas')[1]?.style.opacity === '1');
            await page.keyboard.press('Home');
            await page.waitForFunction(views => views.at(-1).zoom === 1, views);
        }
        // The sailing boat never stands still, so its place comes from the scene.
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(() => document.querySelector('#world-stage img')?.currentSrc.includes('sunset') &&
            document.querySelectorAll('#world-stage picture').length === 1);
        const boat = await page.evaluate(() => [...document.querySelectorAll('#world-stage canvas')].find(node => node.flight).flight(0, 'boat'));
        await page.mouse.click(boat.x * 1280, boat.y * 720);
        await page.waitForFunction(views => views.at(-1)?.zoom > 3, views);
    }, {viewport: {width: 1280, height: 720}, timeout: 20000,
        setup: async page => { await curious(page); await page.emulateMedia({reducedMotion: 'reduce'}); }}));

test('calm mode changes landscape by arrows, keys and swipe, and crossfades its sound', () =>
    inStudio(ordinaryDay, async page => {
        const current = () => page.locator('.studio-worlds .env-btn.active').getAttribute('data-env');
        const next = page.locator('.calm-switch .calm-next');
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#calm-exit').waitFor({state: 'visible'});
        // At rest the control is invisible; it only surfaces after touch or movement.
        assert.equal(await next.evaluate(node => getComputedStyle(node).opacity), '0');
        assert.equal(await current(), 'bamboo');
        await next.click();
        assert.equal(await current(), 'sunset');
        assert.equal(await page.locator('.calm-world-name').textContent(), 'חוף השקיעה');
        assert.equal(await page.locator('.calm-dots i.active').count(), 1);
        await page.keyboard.press('ArrowLeft');
        assert.equal(await current(), 'alpine');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowRight');
        assert.equal(await current(), 'sakura', 'previous wraps around');
        // Dragging the scene to the right pulls in the next landscape.
        await page.mouse.move(120, 420);
        await page.mouse.down();
        await page.mouse.move(200, 425, {steps: 4});
        await page.mouse.up();
        assert.equal(await current(), 'bamboo', 'swipe wraps to the first landscape');
        assert.equal(await page.locator('#calm-sound').getAttribute('aria-pressed'), 'true');
        await page.waitForFunction(() => window.testMedia.some(element =>
            element.currentSrc.endsWith('/stream.mp3') && !element.paused && element.currentTime > .05));
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Escape');
        assert.equal(await current(), 'sunset', 'the landscape chosen in calm mode stays');
        assert.equal(await page.locator('#btn-ambience').getAttribute('aria-pressed'), 'false');
        await page.keyboard.press('ArrowLeft');
        assert.equal(await current(), 'sunset', 'arrows do nothing outside calm mode');
    }, {setup: page => page.addInitScript(() => {
        const NativeAudio = Audio;
        window.testMedia = [];
        window.Audio = function (...args) {
            const element = new NativeAudio(...args);
            window.testMedia.push(element);
            return element;
        };
    })}));

test('calm mode keeps the selected landscape in the offline package', () =>
    inStudio(ordinaryDay, async page => {
        await page.locator('#world-picker').click();
        await page.locator('#world-dialog [data-env=sunset]').click();
        const backdrop = page.locator('#world-stage img[src*="sunset-"]');
        await backdrop.waitFor({state: 'visible'});
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#instrument-area').waitFor({state: 'hidden'});
        assert(await backdrop.isVisible());
        assert.equal(await page.locator('#calm canvas, .calm-stops').count(), 0);
        await page.locator('#calm-exit').click();
        assert(await page.locator('#instrument-area').isVisible());
    }, {url: pathToFileURL(resolve('dist/index.html')).href}));

for (const packaged of [false, true]) {
    test('water answers strikes and touches, and shows the whole painting in calm mode' + (packaged ? ' from disk' : ''), async () => {
        const webgl = await chromium.launch({
            channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
            args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        });
        try {
            await inStudio(ordinaryDay, async page => {
                const latest = () => page.evaluate(() => window.testWater.latest);
                await page.locator('.living-water.ready').waitFor({state: 'attached'});
                assert.equal(await page.evaluate(() => window.testWater.banks), 0, 'open water while playing');
                await page.keyboard.press('g');
                await page.waitForFunction(() => window.testWater.waves === 1);
                await page.locator('#btn-instrument').click();
                for (const key of 'agda') await page.keyboard.press(key);
                await page.locator('#calm.arrived').waitFor({state: 'attached'});
                await page.waitForFunction(() => window.testWater.banks === 1);
                assert.equal(await page.locator('#instrument-area').isVisible(), false);
                const before = await latest();
                await page.touchscreen.tap(200, 500);
                await page.waitForFunction(n => window.testWater.latest > n, before);
                const after = await latest();
                await page.touchscreen.tap(200, 100);
                await page.touchscreen.tap(200, 780);
                await page.waitForTimeout(300);
                assert.equal(await latest(), after, 'the sky and the grass are not water');
                await page.keyboard.press('ArrowLeft');
                await page.locator('#world-stage img[src*="sunset-"]').waitFor({state: 'attached'});
                await page.keyboard.press('Escape');
                await page.waitForFunction(() => window.testWater.banks === 0 && !document.getElementById('instrument-area').inert);
                // A landscape chosen before the first water is painted gets its own water.
                await page.reload();
                await page.evaluate(() => document.querySelector('[data-env=alpine]').click());
                await page.locator('.living-water.ready').waitFor({state: 'attached'});
                await page.waitForTimeout(1500);
                assert.equal(await page.evaluate(() => window.testWater.night), 1);
            }, {browserInstance: webgl, timeout: 40000, touch: true, setup: livingWater,
                ...(packaged ? {url: pathToFileURL(resolve('dist/index.html')).href} : {})});
        } finally {
            await webgl.close();
        }
    });
}

test('what is heard is seen: falls in the valley, and waves on the sand with their recording', async t => {
    const webgl = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
    });
    try {
        await inStudio(ordinaryDay, async page => {
            await page.locator('.living-water.ready').waitFor({state: 'attached'});
            assert.equal(await page.locator('.brook').isVisible(), false, 'no bank while playing');
            for (const key of 'agda') await page.keyboard.press(key);
            await page.locator('#calm.arrived').waitFor({state: 'attached'});
            await page.locator('.brook').waitFor({state: 'visible'});
            await page.keyboard.press('ArrowLeft');
            await page.waitForFunction(() => window.testWater.sea > .99);
            await page.locator('.brook').waitFor({state: 'hidden'});
            // The clock of the drawn sea stays with the track that is playing.
            await page.waitForFunction(() => window.testTrack?.currentTime > 0 && !window.testTrack.paused);
            await page.waitForTimeout(3000);
            const gaps = await page.evaluate(async () => {
                const digits = window.testSurf, at = t => {
                    const x = (t % 118 + 118) % 118 * 5, i = Math.floor(x);
                    return (parseInt(digits[i], 36) * (1 - x + i) + parseInt(digits[(i + 1) % digits.length], 36) * (x - i)) / 35;
                };
                const seen = [];
                for (let n = 0; n < 40; n++) {
                    await new Promise(requestAnimationFrame);
                    const now = window.testWater.heard;
                    let best = Infinity;
                    for (let shift = -1; shift <= 1; shift += .05) {
                        const error = window.testWater.sand.reduce((sum, v, i) => sum + Math.abs(v - at(now + shift - .25 + i * .1)), 0);
                        if (error < best) [best, seen[n]] = [error, Math.abs(shift)];
                    }
                }
                return seen.sort((a, b) => a - b);
            });
            const state = await page.evaluate(() => ({delay: window.testWater.delay, frames: window.testWater.frames, sea: window.testWater.sea}));
            t.diagnostic(gaps[20].toFixed(2) + ' seconds apart ' + JSON.stringify(state));
            assert.ok(gaps[20] <= .3, 'the sea is ' + gaps[20] + ' seconds from its sound ' + JSON.stringify(state));
        }, {browserInstance: webgl, timeout: 40000, touch: true, setup: async page => {
            await livingWater(page);
            await page.addInitScript(digits => {
                window.testSurf = digits;
                const Track = window.Audio;
                window.Audio = function (source) { return window.testTrack = new Track(source); };
                // The track leaves the speaker a little after its own clock.
                const connect = AudioContext.prototype.createMediaElementSource;
                AudioContext.prototype.createMediaElementSource = function (track) {
                    window.testContext = this;
                    return connect.call(this, track);
                };
            }, run);
        }});
    } finally {
        await webgl.close();
    }
});

test('calm landscape sound fades in once, and not again when its track loops', () =>
    inStudio(ordinaryDay, async page => {
        for (const key of 'agda') await page.keyboard.press(key);
        await page.waitForFunction(() => window.testSwells === 1);
        await page.evaluate(() => {
            for (let i = 0; i < 3; i++) window.testTrack.dispatchEvent(new Event('playing'));
        });
        assert.equal(await page.evaluate(() => window.testSwells), 1);
    }, {setup: page => page.addInitScript(() => {
        window.testSwells = 0;
        const Track = window.Audio;
        window.Audio = function (source) { return window.testTrack = new Track(source); };
        const ramp = AudioParam.prototype.linearRampToValueAtTime;
        AudioParam.prototype.linearRampToValueAtTime = function (value, time) {
            if (value === .34) window.testSwells++;
            return ramp.call(this, value, time);
        };
    })}));

test('old recording uses selected timbre and switches on future strikes', () =>
    inStudio(ordinaryDay, async page => {
        await page.keyboard.press('a');
        await page.locator('#btn-instrument').click();
        await page.keyboard.press('a');
        await page.locator('#record-library').click();
        assert.equal(await page.locator('.rec-play').count(), 1);
        await page.locator('.rec-play').click();
        await page.waitForFunction(() => window.testStrikes.length >= 3);
        await page.locator('#btn-instrument').click();
        await page.waitForFunction(() => window.testStrikes.length >= 4);
        const [wood, metal, first, afterSwitch] = await page.evaluate(() => window.testStrikes.map(strike => strike.buffer));
        assert.notEqual(wood, metal);
        assert.equal(first, metal);
        assert.equal(afterSwitch, wood);
    }, {setup: async page => {
        await trackAudio(page);
        await page.addInitScript(prefix => {
            const id = 'old-take';
            localStorage.setItem(prefix + id, JSON.stringify({id, created: 1760000000000, duration: 3000,
                notes: [[0, 'C4', 'xylophone'], [2700, 'C4', 'xylophone']]}));
        }, prefix);
    }}));

test('packaged launch paths load local nature audio', async () => {
    for (const url of [server.url, pathToFileURL(resolve('dist', 'index.html')).href]) {
        await inStudio(ordinaryDay, async page => {
            assert.equal(await page.locator('.compact-bar:visible').count(), 25);
            await page.locator('#btn-ambience').click();
            for (const [world, track] of Object.entries({bamboo: 'stream', sunset: 'waves', alpine: 'wind', sakura: 'birds'})) {
                if (world !== 'bamboo') {
                    await page.locator('#world-picker').click();
                    await page.locator('#world-dialog [data-env=' + world + ']').click();
                }
                await page.waitForFunction(track => window.testMedia.some(element =>
                    element.currentSrc.endsWith('/' + track + '.mp3') && !element.paused && element.currentTime > .05), track);
            }
        }, {url, setup: page => page.addInitScript(() => {
            const NativeAudio = Audio;
            window.testMedia = [];
            window.Audio = function (...args) {
                const element = new NativeAudio(...args);
                window.testMedia.push(element);
                return element;
            };
        })});
    }
});

test('repository root loads the styled, playable app from a static subdirectory', async () => {
    for (const [viewport, day] of [
        [{width: 390, height: 844}, '2026-12-06'],
        [{width: 844, height: 390}, ordinaryDay],
    ]) {
        await inStudio(day, async page => {
            if (day !== ordinaryDay) assert.equal(await page.locator('#holiday-dialog').isVisible(), false);
            else assert.equal(await page.locator('#holiday-player').isVisible(), false);
            assert.equal(await page.locator('#world-stage').evaluate(el => getComputedStyle(el).position), 'fixed');
            assert.equal(await page.locator('.compact-bar:visible').count(), 25);
            if (viewport.width > viewport.height) {
                const {width} = await page.locator('.compact-instrument').boundingBox();
                const area = await page.locator('#instrument-area').boundingBox();
                assert(width >= area.width * .98);
            }
            await page.locator('.compact-bar').first().click();
            assert.equal(await page.evaluate(() => window.testStrikes.length), 1);
        }, {url: sourceServer.url, viewport, setup: trackAudio});
    }
});

test('a missing Three.js script keeps touch play and the holiday welcome available', () =>
    inStudio('2026-12-06', async page => {
        await page.locator('#holiday-picker').click();
        await page.locator('#holiday-dialog [value=cancel]').click();
        assert.equal(await page.locator('.compact-bar:visible').count(), 25);
        await page.locator('.compact-bar').first().click();
        assert.equal(await page.evaluate(() => window.testStrikes.length), 1);
    }, {setup: async page => {
        await trackAudio(page);
        await page.route('**/vendor/three-r128.min.js', route => route.abort());
    }}));

test('glass leaves the landscape image and button content opaque', () =>
    inStudio(ordinaryDay, async page => {
        const button = page.locator('#world-picker');
        const image = button.locator('img');
        await image.evaluate(img => img.decode());
        const {x, y, width, height} = await image.boundingBox();
        const clip = {x: Math.round(x + width / 2) - 12, y: Math.round(y + height / 2) - 8, width: 24, height: 16};
        async function snapshot() {
            const png = await page.screenshot({clip});
            return page.evaluate(async encoded => {
                const image = new Image();
                image.src = 'data:image/png;base64,' + encoded;
                await image.decode();
                const context = document.createElement('canvas').getContext('2d');
                context.drawImage(image, 0, 0);
                return Array.from(context.getImageData(0, 0, image.width, image.height).data);
            }, png.toString('base64'));
        }
        const original = await snapshot();
        assert(await button.evaluate(element => {
            const layer = getComputedStyle(element, '::before');
            return layer.zIndex === '-1' && layer.backdropFilter.includes('blur') &&
                [element, ...element.children].every(child => {
                    const style = getComputedStyle(child);
                    return style.filter === 'none' && style.opacity === '1';
                });
        }));
        await page.addStyleTag({content: '#world-picker::before { display: none }'});
        // Chrome can round a channel one level differently even after restoring the same layer.
        const plain = await snapshot();
        assert.equal(plain.length, original.length);
        assert(plain.every((value, i) => Math.abs(value - original[i]) <= 1),
            'glass must preserve thumbnail colors within one 8-bit rounding step');
    }));

test('desktop WebGL renders and updates the instrument', async () => {
    const webgl = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
        for (const url of [server.url, sourceServer.url]) {
            await inStudio(ordinaryDay, async page => {
                await page.locator('#canvas-container canvas').waitFor({state: 'visible'});
                assert.equal(await page.locator('.compact-bar:visible').count(), 0);
                await page.waitForFunction(() => window.testInstrument);
                const surfaces = () => page.evaluate(() => {
                    const {scene} = window.testInstrument;
                    const result = {bars: [], shadows: false};
                    scene.traverse(node => {
                        if (node.isDirectionalLight && node.castShadow && node.shadow.map) result.shadows = true;
                        if (!node.userData.playableBar || !node.castShadow || !node.receiveShadow) return;
                        const surface = node.material.find(material => material.map);
                        const ctx = surface.map.image.getContext('2d', {willReadFrequently:true});
                        // Sample an unprinted corner so changing the note legend cannot change the grain.
                        result.bars.push(Array.from(ctx.getImageData(23, 42, 3, 2).data));
                    });
                    return result;
                });
                const framing = await page.evaluate(() => {
                    const {scene, camera} = window.testInstrument;
                    const hint = document.getElementById('calm-hint').getBoundingClientRect();
                    const dock = document.querySelector('.studio-worlds').getBoundingClientRect();
                    const vertex = new THREE.Vector3();
                    let top = Infinity, bottom = -Infinity;
                    scene.traverseVisible(mesh => {
                        if (!mesh.isMesh || mesh.material.visible === false || mesh.material.transparent) return;
                        const pos = mesh.geometry.attributes.position;
                        for (let i = 0; i < pos.count; i++) {
                            mesh.localToWorld(vertex.fromBufferAttribute(pos, i)).project(camera);
                            const y = (1 - vertex.y) * innerHeight / 2;
                            top = Math.min(top, y);
                            bottom = Math.max(bottom, y);
                        }
                    });
                    return {top, bottom, height: innerHeight, dock: dock.top, hint: hint.top};
                });
                assert(framing.top > framing.height * .38, 'keep the upper sky visible');
                assert(framing.bottom + 8 < Math.min(framing.dock, framing.hint), 'keep the legs clear of controls');
                const initial = await surfaces();
                assert(initial.shadows);
                assert.equal(initial.bars.length, 25);
                await page.locator('#btn-labels').click();
                assert.deepEqual(await surfaces(), initial);
                await page.locator('#btn-instrument').click();
                assert.notDeepEqual((await surfaces()).bars, initial.bars);
                assert.equal(await page.locator('#inst-label').textContent(), 'מטלופון');
                assert.equal(await page.locator('#world-picker').isVisible(), false);
                assert.equal(await page.locator('.studio-chrome .env-btn:visible').count(), 4);
                await page.locator('[data-env=sunset]').click();
                await page.locator('#world-stage img[src$="sunset-wide.webp"]').waitFor({state: 'visible'});
                await page.keyboard.press('a');
                assert.equal(await page.evaluate(() => window.testStrikes.length), 1);
            }, {url, setup: async page => { await trackAudio(page); await observeThree(page); },
                viewport: {width: 1280, height: 800}, ...softwareView(webgl)});
        }
    } finally {
        await webgl.close();
    }
});

test('mobile keys use nearly the full safe width and stay clear of the controls', async t => {
    const webgl = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
        const layouts = [
            [sourceServer.url, {width: 844, height: 260}],
            [sourceServer.url, {width: 1280, height: 590}],
            [sourceServer.url, {width: 844, height: 390}],
            [sourceServer.url, {width: 844, height: 390}, [44, 44]],
            [sourceServer.url, {width: 844, height: 390}, [48, 0]],
            [sourceServer.url, {width: 844, height: 390}, [0, 48]],
            [server.url, {width: 667, height: 330}],
        ];
        for (const [url, viewport, [safeLeft, safeRight] = [0, 0]] of layouts) {
            await inStudio('2026-12-06', async page => {
                await page.locator('#holiday-play').tap();
                await page.waitForFunction(() => window.testInstrument);
                if (safeLeft || safeRight) {
                    await page.addStyleTag({content: `#instrument-area {
                        --instrument-left-inset: ${safeLeft}px;
                        --instrument-right-inset: ${safeRight}px;
                    }`});
                    await page.waitForFunction(([left, right]) => {
                        const area = document.querySelector('#instrument-area').getBoundingClientRect();
                        // The camera is framed for the container box; the canvas itself covers the screen.
                        const box = document.querySelector('#canvas-container').getBoundingClientRect();
                        return area.left === left && innerWidth - area.right === right &&
                            Math.abs(window.testInstrument.camera.aspect - box.width / box.height) < .005;
                    }, [safeLeft, safeRight]);
                }
                await waitForSettledFrame(page);
                assert.equal(await page.locator('.env-btn:visible').count(), 0);
                assert.equal(await page.locator('#world-picker').isVisible(), true);
                assert.equal(await page.locator('#record-label').isVisible(), false);
                assert.equal(await page.locator('.rec-library-label').isVisible(), false);

                const layout = await page.evaluate(() => {
                    const {scene, camera} = window.testInstrument;
                    const canvas = document.querySelector('#canvas-container canvas');
                    const rect = canvas.getBoundingClientRect();
                    const chrome = document.querySelector('.studio-chrome').getBoundingClientRect();
                    const bars = [];
                    scene.traverse(mesh => {
                        if (mesh.userData.playableBar) bars.push(mesh);
                    });
                    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
                    const project = point => ({
                        x: rect.left + (point.x + 1) * rect.width / 2,
                        y: rect.top + (1 - point.y) * rect.height / 2,
                    });
                    const vertex = new THREE.Vector3();
                    const points = bars.map((mesh, index) => {
                        const vertices = mesh.geometry.getAttribute('position');
                        for (let i = 0; i < vertices.count; i++) {
                            vertex.fromBufferAttribute(vertices, i);
                            const {x, y} = project(mesh.localToWorld(vertex).project(camera));
                            left = Math.min(left, x);
                            right = Math.max(right, x);
                            top = Math.min(top, y);
                            bottom = Math.max(bottom, y);
                        }
                        const {height, depth} = mesh.geometry.parameters;
                        const {x, y} = project(mesh.localToWorld(vertex.set(0, height / 2, depth * .28)).project(camera));
                        const reachable = document.elementFromPoint(x, y) === canvas;
                        if (index < 15) return {x, y, reachable};
                        const rear = project(mesh.localToWorld(vertex.set(0, height / 2, depth * -.44)).project(camera));
                        const front = project(mesh.localToWorld(vertex.set(0, height / 2, depth * .44)).project(camera));
                        return {x, y, reachable, surfaceHeight: front.y - rear.y};
                    });
                    return {left, right, top, bottom, points, controlsBottom: chrome.bottom,
                        stageHeight: document.querySelector('#canvas-container').getBoundingClientRect().height, viewportWidth: visualViewport.width, viewportHeight: visualViewport.height};
                });
                const name = viewport.width + '×' + viewport.height +
                    (safeLeft || safeRight ? ` with ${safeLeft}/${safeRight} px side insets` : '');
                const playableWidth = layout.right - layout.left;
                const safeWidth = layout.viewportWidth - safeLeft - safeRight;
                t.diagnostic(name + ': ' + (playableWidth / layout.viewportWidth * 100).toFixed(1) +
                    '% of the viewport, ' + (playableWidth / safeWidth * 100).toFixed(1) + '% of the safe width, ' +
                    `side gaps ${layout.left.toFixed(1)}/${(layout.viewportWidth - layout.right).toFixed(1)} px`);
                assert(playableWidth >= .949 * safeWidth, 'keys must reach 95% of safe screen width at ' + name);
                assert(Math.abs(layout.left - (layout.viewportWidth - layout.right)) <= 4, 'uncentered keys at ' + name);
                assert(layout.left >= 0 && layout.right <= layout.viewportWidth, 'clipped keys at ' + name);
                assert(layout.points[0].x >= safeLeft && layout.points[14].x <= layout.viewportWidth - safeRight,
                    'edge touch points must be in the safe area at ' + name);
                assert(layout.top >= layout.controlsBottom && layout.bottom <= layout.viewportHeight, name);
                assert.equal(layout.points.length, 25);
                // Drawing spans the whole screen even where the framing box sits below the header,
                // so keys rising and halves sliding out during the fold are not clipped.
                const cover = await page.evaluate(() => {
                    const rect = document.querySelector('#canvas-container canvas').getBoundingClientRect();
                    return [rect.left, rect.top, rect.width, rect.height].map(Math.round).join(',');
                });
                assert.equal(cover, [0, 0, viewport.width, viewport.height].join(','), 'canvas must cover the screen at ' + name);
                assert(layout.points.every(point => point.reachable), 'key covered at ' + name);

                const sharps = layout.points.slice(15);
                const shortestSharp = Math.min(...sharps.map(point => point.surfaceHeight));
                t.diagnostic(name + ': shortest sharp surface ' + shortestSharp.toFixed(1) + ' px');
                assert(shortestSharp >= Math.min(layout.stageHeight * .14, safeWidth * .065),
                    'shortest sharp is too small at ' + name);

                await page.locator('#record-toggle').tap();
                for (const {x, y} of [layout.points[0], layout.points[7], layout.points[14], ...sharps]) {
                    await page.touchscreen.tap(x, y);
                }
                await page.locator('#record-toggle').tap();
                const captured = await page.evaluate(prefix => {
                    const key = Object.keys(localStorage).find(item => item.startsWith(prefix));
                    return JSON.parse(localStorage.getItem(key)).notes.map(note => note[1]);
                }, prefix);
                assert.deepEqual(captured,
                    ['C4', 'C5', 'C6', 'C#4', 'D#4', 'F#4', 'G#4', 'A#4', 'C#5', 'D#5', 'F#5', 'G#5', 'A#5']);

                await page.locator('#world-picker').tap();
                assert.equal(await page.locator('#world-dialog .env-btn:visible').count(), 4);
                await page.locator('#world-dialog [data-env=alpine]').tap();
                await page.locator('#world-dialog').waitFor({state: 'hidden'});
                await page.locator('#world-stage img[src$="alpine-wide.webp"]').waitFor({state: 'visible'});
                assert.equal(await page.locator('.env-btn:visible').count(), 0);
                assert.match(await page.locator('#world-picker').getAttribute('aria-label'), /אגם ירח/);
                const library = page.locator('#record-library');
                assert.equal(await library.getAttribute('aria-label'), 'ההקלטות שלי');
                await library.tap();
                assert.equal(await page.locator('#record-dialog .rec-play').count(), 1);
            }, {url, viewport, ...softwareView(webgl), touch: true, setup: observeThree});
        }
    } finally {
        await webgl.close();
    }
});

test('portrait 3D without living water plays both octaves and reverses the shutters across a rotation', async () => {
    const webgl = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
        await inStudio(ordinaryDay, async page => {
            await page.waitForFunction(() => window.testInstrument?.camera.isOrthographicCamera);
            const keys = await page.evaluate(() => {
                const {scene, camera} = window.testInstrument;
                const rect = document.querySelector('#canvas-container canvas').getBoundingClientRect();
                const points = [];
                scene.traverse(bar => {
                    if (!bar.userData.playableBar) return;
                    const v = new THREE.Vector3(0, .11, bar.geometry.parameters.depth * .23);
                    bar.localToWorld(v).project(camera);
                    points.push({id: bar.parent.name, x: rect.left + rect.width * (1 + v.x) / 2,
                        y: rect.top + rect.height * (1 - v.y) / 2});
                });
                return points;
            });
            assert.equal(keys.length, 25);
            assert(keys[0].y > keys[7].y);
            assert(keys[14].x - keys[7].x > 390 * .82);
            await page.locator('#record-toggle').tap();
            for (const key of keys) await page.touchscreen.tap(key.x, key.y);
            await page.locator('#record-toggle').tap();
            assert.deepEqual(await page.evaluate(prefix => {
                const key = Object.keys(localStorage).find(item => item.startsWith(prefix));
                return JSON.parse(localStorage.getItem(key)).notes.map(note => note[1]);
            }, prefix), keys.map(key => key.id));

            for (const key of 'agda') await page.keyboard.press(key);
            await page.waitForFunction(() =>
                Math.abs(window.testInstrument.scene.getObjectByName('C#4').rotation.z) > .8);
            assert.equal(await page.locator('#instrument-area').evaluate(el => getComputedStyle(el).opacity), '1');
            await page.setViewportSize({width: 844, height: 390});
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => {
                const {scene, camera} = window.testInstrument;
                return camera.isPerspectiveCamera && !document.getElementById('instrument-area').inert &&
                    scene.getObjectByName('C#4').rotation.z === 0;
            });
            await page.emulateMedia({reducedMotion: 'reduce'});
            for (const key of 'agda') await page.keyboard.press(key);
            assert.equal(await page.locator('#instrument-area').isVisible(), false);
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#instrument-area').isVisible(), true);
        }, {...softwareView(webgl), touch: true, setup: async page => {
            await withoutLivingWater(page);
            await observeThree(page);
        }});
    } finally {
        await webgl.close();
    }
});

test('path over the living water plays every note, sinks, and survives a rotation', async () => {
    const webgl = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
        // Keep CI deterministic. Local Edge can render the interactive sequence in real time.
        args: !process.env.CI && process.env.PLAYWRIGHT_CHANNEL === 'msedge'
            ? ['--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
        await inStudio(ordinaryDay, async page => {
            await page.locator('.living-water.ready').waitFor({state: 'attached'});
            await page.locator('#canvas-container canvas:not(.awaiting-water)').waitFor();
            await page.waitForFunction(() => window.testInstrument?.camera.isPerspectiveCamera);
            const keys = await page.evaluate(() => {
                const {scene, camera} = window.testInstrument;
                const rect = document.querySelector('#canvas-container canvas').getBoundingClientRect();
                const points = [];
                scene.traverse(bar => {
                    if (!bar.userData.playableBar) return;
                    const v = bar.getWorldPosition(new THREE.Vector3()).project(camera);
                    points.push({id: bar.parent.name, x: rect.left + rect.width * (1 + v.x) / 2,
                        y: rect.top + rect.height * (1 - v.y) / 2});
                });
                return points;
            });
            assert.equal(keys.length, 25);
            // An egret stands on the highest bar, which still plays under it.
            await page.locator('.perch').waitFor();
            const perch = await page.locator('.perch').boundingBox();
            const top = keys.find(key => key.id === 'C6');
            assert(Math.abs(perch.x + 60 - top.x) < 40 && Math.abs(perch.y + 96 - top.y) < 14);
            // A software-rendered tap can return after the 2.5s auto-hide.
            // Sample the control as each water touch bubbles past the canvas.
            const water = {x:365, y:440};
            await page.evaluate(({x,y}) => {
                window.waterTouches = [];
                document.addEventListener('pointerdown', event => {
                    if (Math.abs(event.clientX-x) > 1 || Math.abs(event.clientY-y) > 1) return;
                    const mode = document.querySelector('.play-mode');
                    const style = getComputedStyle(mode);
                    window.waterTouches.push(mode.classList.contains('awake') &&
                        style.pointerEvents === 'auto' && style.visibility === 'visible' &&
                        mode.getBoundingClientRect().width > 0);
                });
            }, water);
            await page.locator('#record-toggle').tap();
            for (const [i, key] of keys.entries()) {
                if (i % 6 === 0) await page.touchscreen.tap(water.x, water.y);
                await page.touchscreen.tap(key.x, key.y);
            }
            await page.locator('#record-toggle').tap();
            assert.deepEqual(await page.evaluate(() => window.waterTouches), Array(5).fill(true));
            assert.deepEqual(await page.evaluate(prefix => {
                const key = Object.keys(localStorage).find(item => item.startsWith(prefix));
                return JSON.parse(localStorage.getItem(key)).notes.map(note => note[1]);
            }, prefix), keys.map(key => key.id));

            // Back in calm the egret leaves, and the bars stay the only scene to follow below.
            await page.locator('.play-mode [data-mode=calm]').evaluate(node => node.click());
            await page.locator('.perch').waitFor({state: 'hidden'});
            const depth = () => page.evaluate(() => {
                const {scene} = window.testInstrument;
                const bar = scene.getObjectByName('C#4');
                // Its upper face, since a floating bar reaches below the surface.
                return bar.position.y + .119 * bar.scale.y;
            });
            assert(await depth() > 0);
            for (const key of 'agda') await page.keyboard.press(key);
            await page.locator('#calm.arrived').waitFor({state: 'attached'});
            assert(await depth() < 0, 'the bars went under the water');
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => !document.getElementById('instrument-area').inert);
            assert(await depth() > 0);

            // Turn the phone in the middle of the fold: the framed instrument takes over.
            for (const key of 'agda') await page.keyboard.press(key);
            await page.waitForFunction(() =>
                Math.abs(window.testInstrument.scene.getObjectByName('C#4').rotation.z) > .8);
            await page.setViewportSize({width: 844, height: 390});
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => {
                const bar = window.testInstrument.scene.getObjectByName('C#4');
                return !document.getElementById('instrument-area').inert && bar.rotation.z === 0 &&
                    bar.scale.x === 1 && bar.parent.parent.visible;
            });
            await page.setViewportSize({width: 390, height: 844});
            await page.waitForFunction(() => window.testInstrument.scene.getObjectByName('C#4').scale.x !== 1);
            await page.emulateMedia({reducedMotion: 'reduce'});
            for (const key of 'agda') await page.keyboard.press(key);
            await page.locator('#calm.arrived').waitFor({state: 'attached'});
            assert.equal(await page.locator('#instrument-area').isVisible(), false);
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('#instrument-area').isVisible(), true);
        }, {...softwareView(webgl), timeout: 40000, touch: true, setup: async page => {
            await curious(page);
            await livingWater(page);
            await observeThree(page);
        }});
    } finally {
        await webgl.close();
    }
});

test('short landscape recovers 3D after resizing, rotating and toggling fullscreen', async () => {
    const webgl = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium',
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
        await inStudio(ordinaryDay, async page => {
            const stage = page.locator('#instrument-area');
            const canvas = stage.locator('canvas');
            const keys = stage.locator('.compact-bar');
            await page.locator('.layout-diagnostics').filter({hasText: 'Compact'}).waitFor();
            await canvas.waitFor({state: 'hidden'});
            assert.equal(await keys.filter({visible: true}).count(), 25);
            assert(await stage.evaluate(area => {
                const controlsBottom = document.querySelector('.studio-chrome').getBoundingClientRect().bottom;
                const bounds = [...area.querySelectorAll('.compact-bar')].map(key => key.getBoundingClientRect());
                const left = Math.min(...bounds.map(rect => rect.left));
                const right = Math.max(...bounds.map(rect => rect.right));
                return right - left >= visualViewport.width * .95 && bounds.every(rect =>
                    rect.top >= controlsBottom && rect.bottom <= visualViewport.height);
            }));
            await page.locator('#record-toggle').tap();
            await stage.locator('.compact-bar[data-index="0"]').tap();
            await stage.locator('.compact-bar[data-index="14"]').tap();
            await page.locator('#record-toggle').tap();
            assert.deepEqual(await page.evaluate(prefix => {
                const key = Object.keys(localStorage).find(item => item.startsWith(prefix));
                return JSON.parse(localStorage.getItem(key)).notes.map(note => note[1]);
            }, prefix), ['C4', 'C6']);

            await page.setViewportSize({width: 390, height: 844});
            await canvas.waitFor({state: 'visible'});
            assert.equal(await keys.filter({visible: true}).count(), 0);
            await page.setViewportSize({width: 844, height: 390});
            await canvas.waitFor({state: 'visible'});
            await page.locator('.layout-diagnostics').filter({hasText: '95.0% screen'}).waitFor();
            assert.equal(await keys.filter({visible: true}).count(), 0);
            const fullscreen = page.locator('#btn-fullscreen');
            await fullscreen.tap();
            await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
            await canvas.waitFor({state: 'visible'});
            await fullscreen.tap();
            await page.waitForFunction(() => document.fullscreenElement === null);
            await page.locator('.layout-diagnostics').filter({hasText: '95.0% screen'}).waitFor();
        }, {
            url: sourceServer.url + '?layout=1',
            viewport: {width: 844, height: 170},
            ...softwareView(webgl),
            touch: true,
        });
    } finally {
        await webgl.close();
    }
});

// A resize updates the camera at once, but moves the keys only in the next frame.
// Measure only after a frame has been rendered with the camera as it is now.
function waitForSettledFrame(page) {
    return page.waitForFunction(() => {
        const view = window.testInstrument;
        return view && view.camera.projectionMatrix.elements.every((value, i) => value === view.rendered[i]);
    });
}

async function observeThree(page) {
    await page.route('**/vendor/three-r128.min.js', async route => {
        const response = await route.fetch();
        const hook = () => {
            THREE.WebGLRenderer = class extends THREE.WebGLRenderer {
                constructor(...args) {
                    super(...args);
                    const render = this.render;
                    this.render = (scene, camera) => {
                        render.call(this, scene, camera);
                        // The pose is applied just before a render, so a frame rendered with the
                        // current projection also has the keys where that camera expects them.
                        window.testInstrument = {scene, camera, rendered: camera.projectionMatrix.elements.slice()};
                    };
                }
            };
        };
        await route.fulfill({response, body: (await response.text()) + '\n;(' + hook.toString() + ')();'});
    });
}

test('manual playing cancels the scheduled holiday song', () =>
    inStudio('2026-12-06', async page => {
        assert.equal(await page.locator('#holiday-play').getAttribute('data-state'), 'playing');
        await page.keyboard.press('a');
        assert.equal(await page.locator('#holiday-play').getAttribute('data-state'), 'idle');
        await page.waitForTimeout(3400);
        assert.equal(await page.evaluate(() => window.testStrikes.length), 1);
    }, {setup: trackAudio}));

for (const blocked of [false, true]) {
    test('file holiday playback ' + (blocked ? 'waits for one tap when blocked' : 'starts automatically'), async () => {
        const policy = blocked ? 'document-user-activation-required' : 'no-user-gesture-required';
        const instance = await chromium.launch({
            channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
            args: ['--disable-webgl', '--autoplay-policy=' + policy],
        });
        try {
            await inStudio('2026-12-12', async page => {
                if (blocked) {
                    // Avoid automation input while the browser decides whether to allow autoplay.
                    await page.waitForTimeout(3800);
                    assert.equal(await page.locator('#holiday-play').getAttribute('aria-label'), 'נגן עכשיו את שיר החג');
                    assert.equal(await page.evaluate(() => window.testStrikes.length), 0);
                    await page.locator('#holiday-play').click();
                }
                await page.waitForFunction(() => window.testStrikes.some(({context, at}) =>
                    context.state === 'running' && context.currentTime >= at));
                const first = await page.evaluate(() => window.testStrikes[0].time);
                assert(first >= 2900);
                assert.equal(await page.locator('#holiday-countdown').isVisible(), false);
            }, {url: pathToFileURL(resolve('dist/index.html')).href, browserInstance: instance, setup: trackAudio});
        } finally {
            await instance.close();
        }
    });
}

// Runs the film's long rests and scenes six times faster, from the moment the test asks.
async function hurried(page) {
    await curious(page);
    await page.addInitScript(() => {
        const wait = window.setTimeout, clock = performance.now.bind(performance);
        let since = Infinity;
        window.setTimeout = (job, delay = 0, ...rest) => wait(job, delay >= 8000 ? delay / 6 : delay, ...rest);
        performance.now = () => clock() + Math.max(0, clock() - since) * 5;
        window.hurry = () => { since = clock(); };
        window.filming = () => Number(document.querySelector('.film-shot')?.style.opacity ?? -1);
        window.views = [];
        window.heard = [];
        addEventListener('DOMContentLoaded', () => {
            const stage = document.getElementById('world-stage');
            stage.addEventListener('valleyview', e => views.push(e.detail), true);
            stage.addEventListener('valleylisten', e => heard.push(e.detail), true);
        });
    });
}

test('automatic scenes dissolve in and out of a still wide view, and give way to a touch', () =>
    inStudio(ordinaryDay, async page => {
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#calm.arrived').waitFor({state:'attached'});
        assert.equal(await page.evaluate(() => awake), 1, 'the screen stays on for the film');
        await page.evaluate(() => hurry());
        await page.waitForFunction(() => heard.at(-1)?.zoom > 1);
        assert.equal(await page.evaluate(() => filming()), 0, 'the place is heard before it is seen');
        await page.waitForFunction(() => filming() === 1);
        assert(await page.locator('.film-shot canvas').first().evaluate(canvas => canvas.width > 1));
        await page.waitForFunction(() => filming() === -1);
        assert.equal(await page.evaluate(() => views.filter(v => v.zoom > 1).length), 0, 'the camera never travels');
        assert.equal(await page.evaluate(() => heard.at(-1).zoom), 1);
        // A touch while the next scene is still faint keeps the wide view.
        await page.waitForFunction(() => {
            if (!(filming() > 0 && filming() < .4)) return false;
            document.getElementById('calm').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, clientX: 200, clientY: 90, pointerId: 9, button: 0}));
            return true;
        });
        await page.waitForFunction(() => filming() === -1);
        assert.equal(await page.evaluate(() => views.filter(v => v.zoom > 1).length), 0);
        // Another landscape ends a scene and starts its own film.
        await page.evaluate(() => document.getElementById('calm').dispatchEvent(new PointerEvent('pointercancel', {bubbles: true, pointerId: 9})));
        await page.waitForFunction(() => filming() === 1);
        await page.keyboard.press('ArrowLeft');
        await page.waitForFunction(() => filming() === -1);
        assert.equal(await page.locator('.studio-worlds .env-btn.active').getAttribute('data-env'), 'sunset');
        // The button starts the next scene without the long rest, and stopping lets the screen go.
        await page.locator('#calm-camera').evaluate(node => node.click());
        await page.waitForFunction(() => filming() === -1 && awake === 0);
        await page.locator('#calm-camera').evaluate(node => node.click());
        await page.waitForFunction(() => filming() === 0);
        assert(await page.evaluate(() => awake) === 1);
    }, {timeout:45000, setup:async page => {
        await hurried(page);
        await page.addInitScript(() => {
            Element.prototype.setPointerCapture = () => {};
            window.awake = 0;
            Object.defineProperty(navigator, 'wakeLock', {value: {async request() {
                awake++;
                const lock = new EventTarget();
                lock.release = async () => { awake--; };
                return lock;
            }}});
        });
    }}));

test('automatic close-up is handed over to a touch, respects reduced motion and pauses for the visit', () =>
    inStudio(ordinaryDay, async page => {
        const camera = page.locator('#calm-camera');
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#calm.arrived').waitFor({state:'attached'});
        await page.evaluate(() => hurry());
        await page.waitForFunction(() => filming() === 1);
        const session = await page.context().newCDPSession(page);
        const touch = (type, xs) => session.send('Input.dispatchTouchEvent', {
            type, touchPoints: xs.map((x,id) => ({id,x,y:410})),
        });
        await touch('touchStart', [140,240]);
        const frozen = await page.evaluate(() => views.at(-1));
        assert(frozen.zoom > 1.5, 'the touch keeps the place of the close-up');
        await page.waitForTimeout(350);
        assert.deepEqual(await page.evaluate(() => views.at(-1)), frozen);
        await touch('touchMove', [130,250]);
        await touch('touchEnd', []);
        await page.waitForFunction(z => views.at(-1).zoom > z, frozen.zoom);
        await page.waitForFunction(() => filming() === -1);
        const zoom = await page.evaluate(() => views.at(-1).zoom);
        assert(Math.abs(zoom / frozen.zoom - 1.2) < .001);
        await camera.click();
        assert.equal(await camera.getAttribute('aria-pressed'), 'false');
        await page.keyboard.press('+');
        await page.waitForFunction(z => views.at(-1).zoom > z, zoom);
        await page.waitForFunction(() => {
            const detail = document.querySelector('#world-stage canvas:nth-last-child(2)');
            return detail?.width > 1 && detail.style.opacity === '1' && getComputedStyle(detail).opacity === '1';
        });
        // Continue pinching through a reversal without waiting for a settled view.
        const beforePinch = await page.evaluate(() => views.at(-1).zoom);
        await touch('touchStart', [170,210]);
        for (let span=24; span<=168; span+=4) {
            await touch('touchMove', [190-span,190+span]);
        }
        await page.waitForFunction(z => views.at(-1).zoom > Math.min(7*z, 24), beforePinch);
        const detail = page.locator('#world-stage canvas:nth-last-child(2)');
        await page.waitForFunction(() => document.querySelector('#world-stage canvas:nth-last-child(2)').style.opacity === '1');
        let sharp = 0;
        for (let span=166; span>=110; span-=2) {
            await touch('touchMove', [190-span,190+span]);
            if (await detail.evaluate(c => Number(c.style.opacity) > .9)) sharp++;
        }
        assert(sharp > 14, 'keep detail visible during a moving pinch');
        await touch('touchEnd', []);
        await page.keyboard.press('Home');
        await page.waitForFunction(() => views.at(-1).zoom === 1);
        await page.waitForTimeout(500);
        assert.equal(await page.locator('#world-stage canvas[style*="opacity: 1"]').count(), 0);
        await page.emulateMedia({reducedMotion:'reduce'});
        await camera.waitFor({state:'hidden'});
        await page.emulateMedia({reducedMotion:'no-preference'});
        await camera.waitFor({state:'visible'});
        await page.reload();
        for (const key of 'agda') await page.keyboard.press(key);
        await camera.waitFor({state:'visible'});
        assert.equal(await camera.getAttribute('aria-pressed'), 'true', 'the film plays on every arrival');
        // The controls surface with a touch.
        await page.touchscreen.tap(200, 90);
        await camera.click();
        assert.equal(await camera.getAttribute('aria-pressed'), 'false');
        // The pause holds in every landscape.
        await page.keyboard.press('ArrowLeft');
        await page.waitForFunction(() => document.querySelector('.studio-worlds .env-btn.active').dataset.env === 'sunset');
        assert.equal(await camera.isVisible(), true);
        assert.equal(await camera.getAttribute('aria-pressed'), 'false');
    }, {touch:true, timeout:30000, setup:hurried}));

test('overview film resumes after rotation and a stalled withdrawal returns home', () =>
    inStudio(ordinaryDay, async page => {
        for (const key of 'agda') await page.keyboard.press(key);
        await page.locator('#calm.arrived').waitFor({state:'attached'});
        await page.waitForTimeout(900);
        await page.setViewportSize({width:844,height:390});
        await page.evaluate(() => hurry());
        await page.waitForFunction(() => filming() === 1);
        await page.keyboard.press('Home');
        await page.evaluate(() => {
            // Leave the existing live painter running but stall the next still.
            window.Worker = class extends Worker {
                postMessage() { window.stalled = true; }
            };
        });
        await page.keyboard.press('+');
        await page.waitForFunction(() => views.at(-1)?.zoom > 1);
        await page.waitForFunction(() => window.stalled);
        await page.waitForFunction(() => views.at(-1)?.zoom === 1);
        assert.equal(await page.locator('#calm-overview').isVisible(), false);
    }, {touch:true, timeout:30000, setup:hurried}));
