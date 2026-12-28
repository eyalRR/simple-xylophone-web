import {barMap, shapedBlock, variation, woodMap} from './finish.js';
import {barPose, casingPose, ease, halves, OPEN_SECONDS} from './fold.js';
import {createFrame} from './frame.js';
import {createMobileFramer, MIN_KEY_WIDTH} from './mobile-framing.js';
import {NOTES} from './notes.js';
import {createBridge} from './bridge.js';
import {createImmersion} from './immersion.js';
import {createLinks} from './links.js';
import {layPath, LEVEL, pickPath} from './path.js';
import {EYE, FOCAL, groundAt, screenAt} from '../worlds/framing.js';

export function createThreeView({THREE, container, setFlightBand, water, instrument, labelMode, strike, touchWater, onCrossWater, unlockAudio, reportLayout}) {
    if (!THREE) return null;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'default'});
    } catch {
        return null;
    }

    renderer.shadowMap.enabled = true;
    // Cache the shadow pass for the stationary frame. Refresh it for every
    // folding pose, viewport change and restored context, not every glow frame.
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const wideCamera = new THREE.PerspectiveCamera(42, 1, .1, 140);
    const tallCamera = new THREE.OrthographicCamera(-5, 5, 10, -10, .1, 160);
    let camera = wideCamera;
    let portrait = false;
    let standHeight = 1;
    let travelExtent = 20;
    let foldTime = 0;
    // The bars of the upright phone's path, or null for the framed instrument.
    let path = null, pathView, waiting = false;
    const pathCamera = new THREE.PerspectiveCamera(2 * Math.atan(.5 / FOCAL) * 180 / Math.PI, 1, .1, 120);
    pathCamera.position.set(...EYE);
    const immersion = createImmersion(THREE);
    const stillness = matchMedia('(prefers-reduced-motion: reduce)');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .81;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        document.body.classList.add('compact-only');
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
        document.body.classList.remove('compact-only');
        updateViewport();
    });
    container.appendChild(renderer.domElement);

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xdff5e8, 0x26332c, .69);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d0, 1.32);
    keyLight.position.set(-10, 15, -6);
    keyLight.castShadow = true;
    const shadowSize = Math.min(renderer.capabilities.maxTextureSize, 1024);
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    Object.assign(keyLight.shadow.camera, {left: -11, right: 11, top: 9, bottom: -9, near: 3, far: 36});
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.shadow.bias = -.00032;
    keyLight.shadow.normalBias = .018;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88d4ff, .35);
    rimLight.position.set(9, 3, 8);
    scene.add(rimLight);

    const camLookAt = new THREE.Vector3();
    const instrumentWidth = 16.4;
    const shortStandScale = .44;

    function updateViewport() {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (!w || !h) return;

        // The container is the box the instrument is framed for. On phones it sits below the
        // header and inside the notch insets, but the canvas covers the whole screen so that keys
        // rising and halves sliding out during the fold are not clipped at the box edge.
        // frameView keeps the projection relative to the box and only widens what is drawn.
        const box = container.getBoundingClientRect();
        const screenWidth = document.documentElement.clientWidth || w;
        const screenHeight = document.documentElement.clientHeight || h;
        const frameView = (x, y) => camera.setViewOffset(w, h, x - box.left, y - box.top, screenWidth, screenHeight);

        const aspect = w / h;
        const contained = getComputedStyle(container).getPropertyValue('--contain-instrument').trim() === '1';
        const wide = aspect >= 1.15;
        // A longer lens preserves more of the size of the far row.
        const fov = contained ? 28 : (wide ? 40 : 48);
        const tangent = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
        portrait = matchMedia('(orientation: portrait)').matches;
        if (layOnWater(box, screenWidth, screenHeight)) return;
        camera = portrait ? tallCamera : wideCamera;
        camera.aspect = aspect;
        camera.fov = fov;
        let distance, pitch;

        if (portrait) {
            container.parentElement.classList.remove('compact-fit');
            const width = Math.max(8.5, 9.6 * aspect, 8.5 * w / 660);
            const height = width / aspect;
            Object.assign(camera, {left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2});
            pitch = THREE.MathUtils.degToRad(69);
            distance = 30;
            travelExtent = height / Math.sin(pitch) / 2 + 3;
            camLookAt.set(0, 0, 0);
            frameView(0, 0);
            reportLayout?.(8.10 * w / width, '3D · 2');
        } else if (contained) {
            let fit = frameMobile(aspect, tangent);
            // A shallow view can fit the width but leave the rear keys almost edge-on.
            standHeight = 1;
            if (fit.keyWidth < MIN_KEY_WIDTH || fit.pitch < THREE.MathUtils.degToRad(36)) {
                const shortFit = frameWithShortStand(aspect, tangent);
                if (fit.keyWidth < MIN_KEY_WIDTH ||
                    (shortFit.keyWidth >= MIN_KEY_WIDTH && shortFit.pitch > fit.pitch)) {
                    fit = shortFit;
                    standHeight = shortStandScale;
                }
            }
            const compact = fit.keyWidth < MIN_KEY_WIDTH || h < 122;
            container.parentElement.classList.toggle('compact-fit', compact);
            reportLayout?.(compact ? undefined : fit.keyWidth * w, compact ? 'Compact' : '3D');
            if (compact) { setFlightBand(null); return; }
            camLookAt.copy(fit.center);
            ({distance, pitch} = fit);
            frameView(w * fit.shiftX / 2, -h * fit.shiftY / 2);
        } else {
            container.parentElement.classList.remove('compact-fit');
            standHeight = 1;
            reportLayout?.(undefined, 'Desktop 3D');
            const fillRatio = wide ? .77 : .94;
            distance = Math.max(10.5, instrumentWidth / (2 * fillRatio * tangent * aspect),
                4.15 / (tangent * Math.max(.52, 1 - 280 / h)));
            pitch = THREE.MathUtils.degToRad(wide ? 44 : 52);
            camLookAt.set(0, wide ? -.1 : .15, wide ? -1.4 : -.9);
            frameView(0, 0);
        }

        if (!portrait) travelExtent = (distance + 6) * tangent * aspect + 3;
        camera.position.set(camLookAt.x, camLookAt.y + Math.sin(pitch) * distance,
            camLookAt.z + Math.cos(pitch) * distance);
        camera.lookAt(camLookAt);
        camera.updateProjectionMatrix();
        if (portrait || contained) {
            setFlightBand(null);
        } else {
            camera.updateMatrixWorld();
            const {top, bottom} = projectRestingFrame(camera, h);
            const picker = document.querySelector('.studio-chrome .studio-worlds');
            const hint = document.getElementById('calm-hint');
            const dockTop = Math.min(picker?.getBoundingClientRect().top ?? h, hint?.getBoundingClientRect().top ?? h);
            // Restore the old low composition, stopping before the actual dock.
            const shift = Math.min(.085 * h, dockTop - 12 - bottom);
            frameView(0, -shift);
            setFlightBand({
                top: document.querySelector('.studio-head').getBoundingClientRect().bottom + 8,
                bottom: top + shift - 14,
            });
        }
        sizeCanvas(box, screenWidth, screenHeight);
    }

    function sizeCanvas(box, screenWidth, screenHeight) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
        renderer.setSize(screenWidth, screenHeight, false);
        Object.assign(renderer.domElement.style, {
            left: -box.left + 'px', top: -box.top + 'px',
            width: screenWidth + 'px', height: screenHeight + 'px',
        });
        renderer.shadowMap.needsUpdate = true;
        requestInstrumentFrame();
    }

    // An upright phone with living water: the same bars, laid out as a path over the lake.
    function layOnWater(box, width, height) {
        const outlook = portrait ? water?.outlook() : null;
        const turned = Boolean(outlook);
        if (turned !== Boolean(path)) {
            path = turned ? [] : null;
            for (const rack of racks) rack.show(!turned);
            links.mesh.visible = turned;
            immersion.float(wetted, turned);
            if (!turned) immersion.update(0, 0);
            refreshBarMaterials(...finish);
            if (!turned) {
                water?.carry(null);
                waitForWater(false);
            }
        }
        if (!turned) return false;
        container.parentElement.classList.remove('compact-fit');
        const chrome = document.querySelector('.studio-chrome').getBoundingClientRect().bottom;
        pathView = {width, height, horizon: water.outlook().horizon};
        if (foldTime === 0) {
            // Leave room for the controls above, and for the home indicator or a tablet's controls below.
            const dock = [...document.querySelectorAll('.studio-worlds, #calm-hint, .recorder-tools')]
                .map(control => control.getBoundingClientRect())
                .filter(({top, height: tall}) => tall && top > height / 2)
                .map(({top}) => top);
            path = layPath(pathView, {
                top: Math.max(.335, (chrome + 26) / height),
                floor: (Math.min(box.bottom, ...dock) - 18) / height,
            });
            restHorizon = pathView.horizon;
        } else if (!path.length || path.width !== width || path.height !== height) {
            path = layPath({width, height, horizon: restHorizon ?? .23}, {floor: (box.bottom - 18) / height});
        }
        Object.assign(path, {width, height});
        camera = pathCamera;
        camera.aspect = width / height;
        waitForWater(!outlook.ready);
        reportLayout?.(undefined, '3D · path');
        const line = (.5 - pathView.horizon) * height;
        setFlightBand({top: chrome + 4, bottom: line - 14});
        lookUp();
        sizeCanvas(box, width, height);
        return true;
    }
    let restHorizon;
    // The bars appear together with the water that carries them.
    function waitForWater(next) {
        waiting = next;
        renderer.domElement.classList.toggle('awaiting-water', waiting);
    }
    function lookUp() {
        const outlook = path && water.outlook();
        if (!outlook) return;
        pathView.horizon = outlook.horizon;
        pathCamera.rotation.x = -Math.atan(outlook.horizon / FOCAL);
        pathCamera.updateProjectionMatrix();
        pathCamera.updateMatrixWorld();
        requestInstrumentFrame();
    }
    function resettle() {
        const outlook = portrait && water?.outlook();
        if (Boolean(outlook) !== Boolean(path) || (outlook && waiting === outlook.ready)) updateViewport();
        else lookUp();
    }

    // 5. 3D CHROMATIC INSTRUMENT (25 BARS + TRAPEZOID WOODEN FRAME + MALLET)
    const instrumentGroup = new THREE.Group();
    scene.add(instrumentGroup);

    const frameWoodTex = woodMap(THREE, 77);
    const frameMat = new THREE.MeshStandardMaterial({ map: frameWoodTex, roughness: .49, metalness: 0 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1b191a, roughness: 0.92, metalness: 0.05 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xf0bd64, roughness: .30, metalness: .47 });

    const racks = createFrame(THREE, instrumentGroup, scene, frameMat, rubberMat, pinMat);

    // Build 25 Bars
    const bars = [];
    const sharpHitboxes = [];
    const naturalHitboxes = [];
    const barSpacing = 1.03;
    const startX = -((15 - 1) * barSpacing) / 2;

    const gromGeo = new THREE.CylinderGeometry(.087, .101, .041, 12);
    const pinGeo = new THREE.CylinderGeometry(.048, .069, .060, 12);
    const slotGeo = new THREE.BoxGeometry(.072, .008, .012);
    NOTES.forEach((note, idx) => {
        const x = startX + note.posIndex * barSpacing;
        const t = note.posIndex / 14; // 0 (C4 left) -> 1 (C6 right)
        // Extend the treble accidentals towards the player while retaining the rear edge.
        const reach = .35 * t;
        const barLength = note.isSharp ? (2.68 - t * 0.82 + reach) : (4.22 - t * 1.44);
        const barWidth = note.isSharp ? 0.74 : 0.89;
        const barHeight = .238;

        const baseY = note.isSharp ? 0.40 : -0.10;
        const baseZ = note.isSharp ? (-2.25 + t * 0.26 + reach / 2) : (0.38 - t * 0.34);

        const group = new THREE.Group();
        group.name = note.id;
        group.rotation.y = (variation(idx, 32) - .5) * .011;
        group.position.set(x, baseY, baseZ);

        const sideMat = new THREE.MeshStandardMaterial({
            color: note.isSharp ? 0x1d100d : 0x753a21,
            roughness: 0.72,
            metalness: 0.05,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0
        });
        const topMat = new THREE.MeshStandardMaterial({
            ...barMap(THREE, note, instrument, labelMode),
            roughness: 1,
            metalness: 0,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0
        });

        const mats = [sideMat, topMat];
        const mesh = new THREE.Mesh(shapedBlock(THREE, barWidth, barHeight, barLength,
            .122 + .026 * variation(idx, 3), .053 + .012 * variation(idx, 4)), mats);
        // Three's box has six face groups. Only the upper face needs a separate finish.
        const geometry = mesh.geometry;
        const top = geometry.groups[2];
        const end = top.start + top.count;
        geometry.clearGroups();
        geometry.addGroup(0, top.start, 0);
        geometry.addGroup(top.start, top.count, 1);
        geometry.addGroup(end, geometry.index.count - end, 0);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.userData.playableBar = true;
        group.add(mesh);

        // Rubber grommets & brass mounting pins
        const pins = [];
        const metal = pinMat.clone();
        metal.emissive.setHex(0xffb441);
        metal.emissiveIntensity = 0;
        [-0.31, 0.31].forEach((zRatio) => {
            const grom = new THREE.Mesh(gromGeo, rubberMat);
            grom.position.set(0, barHeight * 0.5 + 0.01, barLength * zRatio);
            const pin = new THREE.Mesh(pinGeo, metal);
            pin.position.set(0, barHeight * 0.5 + 0.03, barLength * zRatio);
            const slot = new THREE.Mesh(slotGeo, rubberMat);
            slot.position.y = .03;
            slot.rotation.y = Math.PI * variation(idx, zRatio > 0 ? 20 : 21);
            pin.add(slot);
            group.add(grom, pin);
            pins.push({pin, grom});
        });

        // Slightly generous invisible hitbox for effortless mobile tapping
        const hitMesh = new THREE.Mesh(
            new THREE.BoxGeometry(barWidth * 1.12, barHeight * 2.6, barLength * 1.08),
            new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.userData.barIndex = idx;
        group.add(hitMesh);

        instrumentGroup.add(group);
        if (note.isSharp) {
            sharpHitboxes.push(hitMesh);
        } else {
            naturalHitboxes.push(hitMesh);
        }

        bars.push({
            note, pins, metal, baseX: x,
            group,
            topMat,
            sideMat,
            side: note.posIndex < 6.5 ? -1 : 1,
            tilt: group.rotation.y,
            emissiveColor: new THREE.Color().setHSL(note.hue, 0.85, 0.55),
            baseY,
            baseZ,
            barLength, barWidth,
            yOffset: 0,
            velocity: 0,
            glow: 0,
            vibPhase: 0
        });
    });

    const links = createLinks(THREE, bars);
    const wetted = [rubberMat, links.mesh.material, ...bars.flatMap(bar => [bar.sideMat, bar.topMat, bar.metal])];
    wetted.forEach(immersion.wet);
    const bridge = createBridge(bars.map(({note}) => note));
    scene.add(links.mesh);

    let finish = [instrument, labelMode];
    function refreshBarMaterials(instrument, labelMode) {
        finish = [instrument, labelMode];
        requestInstrumentFrame();
        const isMetal = instrument === 'metallophone';
        bars.forEach((b) => {
            if (b.topMat.map) b.topMat.map.dispose();
            b.topMat.roughnessMap.dispose();
            Object.assign(b.topMat, barMap(THREE, b.note, instrument, labelMode, Boolean(path)));
            b.topMat.needsUpdate = true;

            if (isMetal) {
                b.topMat.metalness = .38;
                b.sideMat.roughness = 0.30;
                b.sideMat.metalness = 0.68;
                b.sideMat.color.setHex(b.note.isSharp ? 0x262a34 : 0xd8c3a0);
            } else {
                b.topMat.metalness = 0;
                b.sideMat.roughness = 0.72;
                b.sideMat.metalness = 0.05;
                b.sideMat.color.setHex(b.note.isSharp ? 0x1d100d : 0x753a21);
            }
        });
    }

    // Quick Animated 3D Mallet Tap Visual
    const malletGroup = new THREE.Group();
    const malletStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.045, 3.2, 8),
        new THREE.MeshStandardMaterial({ color: 0xe3c291, roughness: 0.55 })
    );
    malletStick.rotation.x = Math.PI * 0.5;
    malletStick.position.z = 1.6;
    const malletHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 14),
        new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.35, metalness: 0.15 })
    );
    malletGroup.add(malletStick, malletHead);
    malletGroup.visible = false;
    scene.add(malletGroup);

    let malletScale = 1;
    const malletAnim = { active: false, time: 0, target: new THREE.Vector3() };

    function triggerMalletAt(pos) {
        malletAnim.active = true;
        malletAnim.time = 0;
        malletAnim.target.copy(pos);
        malletGroup.visible = true;
        // On the path the mallet keeps its size on the screen, near and far.
        malletScale = path ? 34 / screenAt(pos.x, pos.y, pos.z, pathView).unit : 1;
        malletGroup.scale.setScalar(malletScale);
        malletGroup.position.set(pos.x, pos.y + 0.9 * malletScale, pos.z + 0.45 * malletScale);
    }

    const ENV_THEMES = {
        bamboo: { hemiSky: 0xdff7e6, hemiGnd: 0x20352a, keyCol: 0xfff0cc, rimCol: 0x7be0b0 },
        sunset: { hemiSky: 0xffc699, hemiGnd: 0x2d1b33, keyCol: 0xffb36b, rimCol: 0xff7aa2 },
        alpine: { hemiSky: 0x8fb8ff, hemiGnd: 0x111a33, keyCol: 0xcbe2ff, rimCol: 0x4ef0d0 },
        sakura: { hemiSky: 0xffd6eb, hemiGnd: 0x29182e, keyCol: 0xffe4f0, rimCol: 0xff9ec7 }
    };
    function setTheme(envKey) {
        const theme = ENV_THEMES[envKey] ?? ENV_THEMES.bamboo;
        hemiLight.color.setHex(theme.hemiSky);
        hemiLight.groundColor.setHex(theme.hemiGnd);
        keyLight.color.setHex(theme.keyCol);
        rimLight.color.setHex(theme.rimCol);
        requestInstrumentFrame();
    }

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const activePointers = new Map(); // pointerId -> lastHitBarIndex

    function hitTestBar(clientX, clientY) {
        if (path) return pickPath(path, clientX, clientY, pathView);
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);

        // Test sharp (upper) bars first for effortless mobile accuracy
        const sharpHits = raycaster.intersectObjects(sharpHitboxes, false);
        if (sharpHits.length > 0) return sharpHits[0].object.userData.barIndex;

        const natHits = raycaster.intersectObjects(naturalHitboxes, false);
        if (natHits.length > 0) return natHits[0].object.userData.barIndex;

        return -1;
    }
    // Where along a floating bar the finger landed, from -.5 to .5.
    let touched = null;
    function touch(index, x, y) {
        const spot = path?.[index], point = spot && groundAt(x, y, pathView, LEVEL);
        touched = point && {index, along: Math.max(-.5, Math.min(.5,
            ((point.x - spot.x) * spot.along.x + (point.z - spot.z) * spot.along.z) / spot.length))};
    }
    const strikePos = new THREE.Vector3();
    function animateNote(index) {
        const b = bars[index];
        requestInstrumentFrame();
        // On the water the plank itself gives way under the strike, where it was touched.
        if (path && !stillness.matches) bridge.press(index, touched?.index === index ? touched.along : 0);
        else b.velocity = -4.2;
        touched = null;
        b.glow = 1.0;
        b.vibPhase = 1.0;

        b.group.getWorldPosition(strikePos);
        triggerMalletAt(strikePos);
    }

    function place(index) {
        const rect = renderer.domElement.getBoundingClientRect();
        const {x, y} = bars[index].group.getWorldPosition(new THREE.Vector3()).project(camera);
        return {x: rect.left + (1 + x) / 2 * rect.width, y: rect.top + (1 - y) / 2 * rect.height};
    }

    // A standing place on the highest bar, clear of its label, and how far the fold has begun.
    function perch() {
        if (!container.offsetWidth || getComputedStyle(container).visibility === 'hidden' ||
            renderer.domElement.classList.contains('awaiting-water')) return null;
        const rect = renderer.domElement.getBoundingClientRect();
        const bar = bars.find(({note}) => note.id === 'C6');
        const point = bar.group.localToWorld(new THREE.Vector3(0, .12, bar.barLength * (path ? .3 : -.3))).project(camera);
        return {
            x: rect.left + (1 + point.x) / 2 * rect.width, y: rect.top + (1 - point.y) / 2 * rect.height,
            scale: Math.max(1.1, Math.min(2, container.offsetWidth / (path ? 340 : 640))),
            away: ease(foldTime, 0, .9),
        };
    }

    const domEl = renderer.domElement;

    domEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        unlockAudio();
        const idx = hitTestBar(e.clientX, e.clientY);
        activePointers.set(e.pointerId, idx);
        if (idx !== -1) {
            touch(idx, e.clientX, e.clientY);
            strike(idx, activePointers.size === 1);
        }
        else touchWater(e.clientX, e.clientY);
    }, { passive: false });

    domEl.addEventListener('pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) return;
        e.preventDefault();
        const idx = hitTestBar(e.clientX, e.clientY);
        const prev = activePointers.get(e.pointerId);
        if (idx !== prev) {
            activePointers.set(e.pointerId, idx);
            if (idx !== -1) {
                touch(idx, e.clientX, e.clientY);
                strike(idx, false);
            }
        }
    }, { passive: false });

    function releasePointer(e) {
        activePointers.delete(e.pointerId);
    }
    domEl.addEventListener('pointerup', releasePointer);
    domEl.addEventListener('pointercancel', releasePointer);
    domEl.addEventListener('pointerleave', releasePointer);
    const clock = new THREE.Clock();

    let instrumentFrame, floated = 0;
    const lively = () => malletAnim.active ||
        bars.some(b => b.glow > .005 || b.vibPhase > .01 || Math.abs(b.velocity) > .001);
    // The bridge rides the water until its bars are released, and stands still for reduced motion.
    const floating = () => path && foldTime === 0 && !stillness.matches && !document.hidden;
    document.addEventListener('visibilitychange', requestInstrumentFrame);
    stillness.addEventListener('change', requestInstrumentFrame);
    function requestInstrumentFrame() {
        if (!instrumentFrame && container.offsetWidth) instrumentFrame = requestAnimationFrame(animate);
    }
    let scaleHighlight = null; // { set: Set<string>, root: string, color: THREE.Color, strength: number }
    function setScaleHighlight(config) {
        if (!config || config.mode === 'none' || !config.scale?.length) {
            scaleHighlight = null;
        } else {
            scaleHighlight = {
                set: new Set(config.scale),
                root: config.rootNote,
                color: new THREE.Color(config.accentColor || '#ffd98a'),
                strength: config.mode === 'glow' ? 0.24 : 0.14,
            };
        }
        requestInstrumentFrame();
    }

    function animate() {
        instrumentFrame = null;
        // Floating needs no more frames than the water. A strike gets all of them.
        if (performance.now() - floated < 30 && !lively()) return requestInstrumentFrame();
        floated = performance.now();
        const dt = Math.min(clock.getDelta(), 0.04);
        const elapsed = clock.elapsedTime;

        // 1. Update Bars (Spring physics + vibration + emissive glow)
        for (let i = 0; i < bars.length; i++) {
            const b = bars[i];
            if (Math.abs(b.yOffset) > 0.0005 || Math.abs(b.velocity) > 0.001) {
                const springForce = -190 * b.yOffset;
                const damping = -16 * b.velocity;
                b.velocity += (springForce + damping) * dt;
                b.yOffset += b.velocity * dt;

            }
            if (b.vibPhase > 0.01) {
                b.vibPhase *= Math.exp(-6 * dt);
                b.group.rotation.x = Math.sin(elapsed * 55) * 0.018 * b.vibPhase;
            } else {
                b.group.rotation.x = 0;
            }
            if (b.glow > 0.005) {
                b.glow *= Math.exp(-4.5 * dt);
                b.topMat.emissive.copy(b.emissiveColor);
                b.topMat.emissiveIntensity = b.glow * 0.7;
                b.sideMat.emissive.copy(b.emissiveColor);
                b.sideMat.emissiveIntensity = b.glow * 0.45;
            } else if (scaleHighlight && scaleHighlight.set.has(b.note.id)) {
                const level = b.note.id === scaleHighlight.root ? scaleHighlight.strength * 1.45 : scaleHighlight.strength;
                b.topMat.emissive.copy(scaleHighlight.color);
                b.topMat.emissiveIntensity = level;
                b.sideMat.emissive.copy(scaleHighlight.color);
                b.sideMat.emissiveIntensity = level * 0.65;
            } else if (b.topMat.emissiveIntensity !== 0) {
                b.topMat.emissiveIntensity = 0;
                b.sideMat.emissiveIntensity = 0;
            }
        }

        // 2. Quick 3D Mallet Tap Animation
        if (malletAnim.active) {
            malletAnim.time += dt;
            const p = malletAnim.time / 0.18;
            if (p >= 1) {
                malletAnim.active = false;
                malletGroup.visible = false;
            } else {
                const dip = Math.sin(p * Math.PI);
                malletGroup.position.set(
                    malletAnim.target.x,
                    malletAnim.target.y + (0.22 + (1 - dip) * 0.85) * malletScale,
                    malletAnim.target.z + 0.35 * malletScale
                );
                malletGroup.rotation.x = -0.35 + dip * 0.42;
            }
        }

        applyPose();
        if (container.offsetWidth) {
            renderer.render(scene, camera);
            if (floating() || lively()) requestInstrumentFrame();
        }
    }

    // Snapshot the assembled instrument once. A resize during folding must
    // not reframe the camera around moving parts or invisible touch targets.
    const corners = [];
    instrumentGroup.updateMatrixWorld(true);
    instrumentGroup.traverse(mesh => {
        if (!mesh.isMesh || mesh.material.visible === false || !mesh.visible) return;
        mesh.geometry.computeBoundingBox();
        const {min, max} = mesh.geometry.boundingBox;
        for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
            corners.push(new THREE.Vector3(x, y, z).applyMatrix4(mesh.matrixWorld));
        }
    });
    function projectRestingFrame(camera, height) {
        const point = new THREE.Vector3();
        let top = Infinity, bottom = -Infinity;
        for (const corner of corners) {
            const y = (1 - point.copy(corner).project(camera).y) * height / 2;
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
        return {top, bottom};
    }

    const frameMobile = createMobileFramer(THREE, instrumentGroup);
    for (const rack of racks) rack.stand.scale.y = shortStandScale;
    const frameWithShortStand = createMobileFramer(THREE, instrumentGroup);
    for (const rack of racks) rack.stand.scale.y = 1;
    new ResizeObserver(updateViewport).observe(container);
    // The box can move without resizing (header height, rotation), which moves the canvas offset.
    addEventListener('resize', updateViewport);

    // The path answers the fold's own timeline. Every bar is released, lifted and turned exactly
    // as in the case, and then goes under the water, from the centre outwards.
    const raft = {places: new Float32Array(100), sizes: new Float32Array(75), tops: new Float32Array(100)};
    const immersed = new Float32Array(25);
    function applyPath() {
        // The bars let go of the water as the fold releases them.
        const afloat = stillness.matches ? 0 : 1 - ease(foldTime, 0, .6);
        const much = stillness.matches ? [1, 0] : bridge.much(afloat);
        immersion.update(1, water.clock(), much);
        if (afloat && path.length) bridge.float(path, water.clock(), much, water.rings());
        bars.forEach((bar, index) => {
            const {note, group} = bar, spot = path[index];
            const {release, lift, roll, highlight} = barPose(note, foldTime);
            const late = Math.abs(note.posIndex - 6.5) * .039;
            const sink = ease(foldTime, 2.3 + late, 3.2 + late);
            const round = spot.length / bar.barLength;
            const flat = spot.width / bar.barWidth;
            // Lying far away a bar is drawn deep, against the foreshortening. Standing on its
            // edge it returns to its own proportions.
            const wide = flat + (Math.min(flat, round * .8) - flat) * Math.sin(roll * Math.PI);
            // Thickness grows with distance, so far bars keep a visible edge.
            const tall = .42 * (1 + .035 * (EYE[2] - spot.z));
            const heave = bridge.planks[index].heave * afloat;
            const heel = Math.atan(bridge.planks[index].tilt) * afloat;
            // Afloat, most of a bar is under the surface, as heavy wood lies in water.
            const draft = .5 * afloat, sunk = .115 * tall * afloat;
            const y = tall * (.12 + .3 * release * .2 + 1.05 * lift * (1 - sink) + bar.yOffset * .55) + heave - draft * .119 - sunk -
                sink * (tall * .3 + spot.width);
            group.position.set(spot.x, y, spot.z);
            group.scale.set(wide, tall + draft, round);
            group.rotation.set(0, Math.atan2(spot.along.x, spot.along.z), 0);
            // Turn over the bar's own length without shearing its scaled body.
            group.rotateX(-heel);
            group.rotateZ(roll * Math.PI * bar.side + bridge.planks[index].pitch * afloat);
            const low = tall / (tall + draft);
            for (const {pin, grom} of bar.pins) {
                pin.rotation.y = release * Math.PI / 2;
                pin.position.y = .119 + (.021 - .075 * release) * low;
                grom.position.y = .119 + (.001 - .04 * release) * low;
                // The heads stay round and low on the water, whatever the stretch of their bar.
                pin.scale.set(round / wide, low, 1);
                grom.scale.copy(pin.scale);
            }
            bar.metal.emissiveIntensity = 1.6 * Math.sin(release * Math.PI) + highlight;
            if (!highlight && bar.glow <= .005 && (!scaleHighlight || !scaleHighlight.set.has(bar.note.id))) bar.topMat.emissiveIntensity = 0;
            if (highlight) {
                bar.topMat.emissive.setHex(0xffaf38);
                bar.topMat.emissiveIntensity = highlight * .58;
            }
            raft.places.set([spot.x, spot.z, spot.along.x, spot.along.z], index * 4);
            raft.sizes.set([spot.length / 2, spot.width / 2, (1 - sink) * (1 - .55 * lift)], index * 3);
            const {r, g, b} = bar.sideMat.color;
            raft.tops.set([r * .34, g * .34, b * .34, Math.max(0, y + .119 * (tall + draft))], index * 4);
            // Each bar leaves a ring where it breaks the surface.
            if (Math.abs(sink - immersed[index]) < .5 && (sink > .35) !== (immersed[index] > .35)) {
                const at = screenAt(spot.x, 0, spot.z, pathView);
                if (water.ripple(at.x, at.y, (note.freq / 261.63) ** .5)) onCrossWater(sink > .35);
            }
            immersed[index] = sink;
        });
        links.tie(1 - ease(foldTime, 0, .35), z => 1 + .05 * (EYE[2] - z), path);
        water.carry(foldTime >= OPEN_SECONDS ? null : raft, foldTime > 0, much);
        if (foldTime > 0) malletGroup.visible = false;
    }

    function applyPose() {
        if (path) return applyPath();
        const state = casingPose(foldTime);
        const positions = racks.map(rack => rack.pose(foldTime, state, portrait, travelExtent, standHeight));
        for (const bar of bars) {
            const {note, group} = bar;
            const index = note.posIndex < 6.5 ? 0 : 1;
            const {side, center} = halves[index];
            const {x, z, span, depth} = positions[index];
            const {release, lift, roll, highlight} = barPose(note, foldTime);
            group.position.set(x + (bar.baseX - center) * span,
                bar.baseY + bar.yOffset + lift * (note.isSharp ? .88 : .37), z + bar.baseZ * depth);
            group.scale.set(1, 1, depth);
            group.rotation.y = bar.tilt;
            group.rotation.z = side * roll * Math.PI * 85 / 180;
            for (const {pin, grom} of bar.pins) {
                pin.rotation.y = release * Math.PI / 2;
                pin.position.y = .14 - .075 * release;
                grom.position.y = .12 - .04 * release;
            }
            bar.metal.emissiveIntensity = 1.6 * Math.sin(release * Math.PI) + highlight;
            if (!highlight && bar.glow <= .005 && (!scaleHighlight || !scaleHighlight.set.has(bar.note.id))) bar.topMat.emissiveIntensity = 0;
            if (highlight) {
                bar.topMat.emissive.setHex(0xffaf38);
                bar.topMat.emissiveIntensity = highlight * .58;
            }
        }

        if (foldTime > .18) {
            // Carry the last strike into the retractable tray on the lower octave.
            const seat = ease(foldTime, .18, .89);
            const low = positions[0];
            malletGroup.visible = true;
            const handle = Math.min(1, low.span * 1.7);
            malletGroup.position.set(low.x - 3.09 * (1 - seat) - 1.6 * handle * seat,
                1.05 + Math.sin(seat * Math.PI) * .83 - 1.47 * seat,
                low.z + (.73 + seat * 2.23) * low.depth);
            malletGroup.rotation.set(-.35 * (1 - seat), Math.PI / 2 * seat, 0);
            malletStick.scale.y = handle;
            malletStick.position.z = 1.6 * handle;
        } else {
            malletStick.scale.y = 1;
            malletStick.position.z = 1.6;
            malletGroup.rotation.y = 0;
            malletGroup.scale.setScalar(1);
            if (!malletAnim.active) malletGroup.visible = false;
        }
    }

    function setFold(time) {
        foldTime = time;
        malletHead.castShadow = malletStick.castShadow = time > .18;
        renderer.shadowMap.needsUpdate = true;
        requestInstrumentFrame();
    }
    return {setFold, lookUp, resettle, animateNote, place, perch, refreshBarMaterials, setTheme, setScaleHighlight, updateViewport};
}
