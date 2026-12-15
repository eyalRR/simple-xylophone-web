import {barPose, casingPose, ease, halves} from './fold.js';
import {createFrame} from './frame.js';
import {createMobileFramer, MIN_KEY_WIDTH} from './mobile-framing.js';
import {NOTES} from './notes.js';

export function createThreeView({THREE, container, instrument, labelMode, strike, unlockAudio, reportLayout}) {
    function createWoodTexture(baseHex, grainHex) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 256;
        const ctx = c.getContext('2d');
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 256, 256);

        ctx.strokeStyle = grainHex;
        ctx.globalAlpha = 0.25;
        for (let i = 0; i < 48; i++) {
            ctx.lineWidth = 1 + Math.random() * 2.5;
            ctx.beginPath();
            const y = Math.random() * 256;
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 14, 170, y + (Math.random() - 0.5) * 14, 256, y);
            ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        tex.repeat.set(3, 1);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    function createBarTopTexture(note, instrument, labelMode) {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 512;
        const ctx = c.getContext('2d');

        if (instrument === 'metallophone') {
            const grad = ctx.createLinearGradient(0, 0, 256, 512);
            if (note.isSharp) {
                // Sleek matte obsidian / gunmetal
                grad.addColorStop(0, '#363b47');
                grad.addColorStop(0.5, '#1e222b');
                grad.addColorStop(1, '#2b303c');
            } else {
                // Brushed silver / champagne anodized aluminum
                grad.addColorStop(0, '#f4efe6');
                grad.addColorStop(0.5, '#dfd4be');
                grad.addColorStop(1, '#cbbda2');
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 512);

            // Subtle brushed metal lines
            ctx.strokeStyle = note.isSharp ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 1.5;
            for (let y = 0; y < 512; y += 6) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(256, y);
                ctx.stroke();
            }
        } else {
            const grad = ctx.createLinearGradient(0, 0, 256, 512);
            if (note.isSharp) {
                // Deep ebony wood
                grad.addColorStop(0, '#2c1e1a');
                grad.addColorStop(0.5, '#1b110f');
                grad.addColorStop(1, '#261815');
            } else {
                // Warm grained rosewood / padauk
                const tones = ['#cf8a77','#dba078','#dbb778','#c1c687','#94b49a','#84acaa','#93abbd'];
                const paint = new THREE.Color(tones[note.posIndex % tones.length]);
                grad.addColorStop(0, '#' + paint.clone().lerp(new THREE.Color('#fff2ce'), .23).getHexString());
                grad.addColorStop(.5, '#' + paint.getHexString());
                grad.addColorStop(1, '#' + paint.multiplyScalar(.87).getHexString());
            }
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 512);

            // Wood grain streaks
            ctx.strokeStyle = note.isSharp ? 'rgba(255,220,190,0.06)' : 'rgba(80,55,35,0.105)';
            for (let i = 0; i < 32; i++) {
                ctx.lineWidth = 1.5 + Math.random() * 2;
                ctx.beginPath();
                const x = Math.random() * 256;
                ctx.moveTo(x, 0);
                ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 18, 256, x, 512);
                ctx.stroke();
            }
        }

        // Crisp border bevel
        ctx.strokeStyle = note.isSharp ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, 248, 504);

        // Note Label
        if (labelMode !== 'off') {
            const text = (labelMode === 'he' ? note.he : note.id).replace('#','♯');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = note.isSharp ? 'bold 78px Arial' : 'bold 112px Arial';
            ctx.fillStyle = (!note.isSharp)
                ? '#28342c'
                : 'rgba(255, 248, 236, 0.94)';
            ctx.fillText(text, 128, 265);
            if (labelMode === 'he') {
                ctx.font = 'bold 48px Arial';
                ctx.fillText(note.id.replace('#', '♯'), 128, 355);
            }
        }

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        tex.anisotropy = 4;
        return tex;
    }

    if (!THREE) return null;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'default'});
    } catch {
        return null;
    }

    const scene = new THREE.Scene();
    const wideCamera = new THREE.PerspectiveCamera(42, 1, .1, 140);
    const tallCamera = new THREE.OrthographicCamera(-5, 5, 10, -10, .1, 160);
    let camera = wideCamera;
    let portrait = false;
    let standHeight = 1;
    let travelExtent = 20;
    let foldTime = 0;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .85;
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
    const hemiLight = new THREE.HemisphereLight(0xdff5e8, 0x26332c, .83);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d0, 1.16);
    keyLight.position.set(8, 16, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88d4ff, 0.55);
    rimLight.position.set(-10, 8, -12);
    scene.add(rimLight);

    const camLookAt = new THREE.Vector3();
    const instrumentWidth = 16.4;
    const shortStandScale = .44;

    function updateViewport() {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (!w || !h) return;

        const aspect = w / h;
        const contained = getComputedStyle(container).getPropertyValue('--contain-instrument').trim() === '1';
        const wide = aspect >= 1.15;
        // A longer lens preserves more of the size of the far row.
        const fov = contained ? 28 : (wide ? 40 : 48);
        const tangent = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
        portrait = matchMedia('(orientation: portrait)').matches;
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
            if (compact) return;
            camLookAt.copy(fit.center);
            ({distance, pitch} = fit);
            camera.setViewOffset(w, h, w * fit.shiftX / 2, -h * fit.shiftY / 2, w, h);
        } else {
            container.parentElement.classList.remove('compact-fit');
            standHeight = 1;
            reportLayout?.(undefined, 'Desktop 3D');
            const fillRatio = wide ? .77 : .94;
            distance = Math.max(10.5, instrumentWidth / (2 * fillRatio * tangent * aspect));
            pitch = THREE.MathUtils.degToRad(wide ? 44 : 52);
            camLookAt.set(0, wide ? -.1 : .15, wide ? -1.4 : -.9);
            camera.setViewOffset(w, h, 0, -h * .085, w, h);
        }

        if (!portrait) travelExtent = (distance + 6) * tangent * aspect + 3;
        camera.position.set(camLookAt.x, camLookAt.y + Math.sin(pitch) * distance,
            camLookAt.z + Math.cos(pitch) * distance);
        camera.lookAt(camLookAt);
        camera.updateProjectionMatrix();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        requestInstrumentFrame();
    }

    // 5. 3D CHROMATIC INSTRUMENT (25 BARS + TRAPEZOID WOODEN FRAME + MALLET)
    const instrumentGroup = new THREE.Group();
    scene.add(instrumentGroup);

    const frameWoodTex = createWoodTexture('#855237', '#43220e');
    const frameMat = new THREE.MeshStandardMaterial({ map: frameWoodTex, roughness: 0.62, metalness: 0.08 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1b191a, roughness: 0.92, metalness: 0.05 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xdab672, roughness: 0.28, metalness: 0.82 });

    const racks = createFrame(THREE, instrumentGroup, scene, frameMat, rubberMat, pinMat);

    // The broad faces stay flat while the narrow bevel catches side light.
    function barGeometry(width, height, length) {
        const radius = height * .26;
        const geometry = new THREE.BoxGeometry(width, height, length, 5, 5, 5);
        const {position, normal, uv} = geometry.attributes;
        const half = new THREE.Vector3(width/2, height/2, length/2);
        const core = half.clone().subScalar(radius);
        const point = new THREE.Vector3();
        const inner = new THREE.Vector3();
        const direction = new THREE.Vector3();
        function faceCoordinate(value, extent) {
            const step = Math.round((value/extent + 1) * 2.5);
            return [-extent, -extent + radius*.45, -extent + radius,
                    extent - radius, extent - radius*.45, extent][step];
        }
        for (let i=0; i<position.count; i++) {
            point.set(faceCoordinate(position.getX(i),half.x),
                      faceCoordinate(position.getY(i),half.y),
                      faceCoordinate(position.getZ(i),half.z));
            inner.set(THREE.MathUtils.clamp(point.x,-core.x,core.x),
                      THREE.MathUtils.clamp(point.y,-core.y,core.y),
                      THREE.MathUtils.clamp(point.z,-core.z,core.z));
            direction.subVectors(point,inner).normalize();
            point.copy(inner).addScaledVector(direction,radius);
            if (normal.getY(i) > .9) uv.setXY(i,point.x/width+.5,.5-point.z/length);
            position.setXYZ(i,point.x,point.y,point.z);
            normal.setXYZ(i,direction.x,direction.y,direction.z);
        }
        return geometry;
    }

    // Build 25 Bars
    const bars = [];
    const sharpHitboxes = [];
    const naturalHitboxes = [];
    const barSpacing = 1.03;
    const startX = -((15 - 1) * barSpacing) / 2;

    NOTES.forEach((note, idx) => {
        const x = startX + note.posIndex * barSpacing;
        const t = note.posIndex / 14; // 0 (C4 left) -> 1 (C6 right)
        const barLength = note.isSharp ? (2.68 - t * 0.82) : (4.22 - t * 1.44);
        const barWidth = note.isSharp ? 0.74 : 0.89;
        const barHeight = 0.22;

        const baseY = note.isSharp ? 0.40 : -0.10;
        const baseZ = note.isSharp ? (-2.25 + t * 0.26) : (0.38 - t * 0.34);

        const group = new THREE.Group();
        group.name = note.id;
        group.position.set(x, baseY, baseZ);

        const topTex = createBarTopTexture(note, instrument, labelMode);
        const sideMat = new THREE.MeshStandardMaterial({
            color: note.isSharp ? 0x221512 : 0x87381f,
            roughness: 0.72,
            metalness: 0.05,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0
        });
        const topMat = new THREE.MeshStandardMaterial({
            map: topTex,
            roughness: 0.68,
            metalness: 0.06,
            emissive: new THREE.Color(0x000000),
            emissiveIntensity: 0
        });

        const mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
        const mesh = new THREE.Mesh(barGeometry(barWidth, barHeight, barLength), mats);
        mesh.userData.playableBar = true;
        group.add(mesh);

        // Rubber grommets & brass mounting pins
        const gromGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 10);
        const pinGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.07, 10);
        const pins = [];
        const metal = pinMat.clone();
        metal.emissive.setHex(0xffb441);
        metal.emissiveIntensity = 0;
        [-0.31, 0.31].forEach((zRatio) => {
            const grom = new THREE.Mesh(gromGeo, rubberMat);
            grom.position.set(0, barHeight * 0.5 + 0.01, barLength * zRatio);
            const pin = new THREE.Mesh(pinGeo, metal);
            pin.position.set(0, barHeight * 0.5 + 0.03, barLength * zRatio);
            const slot = new THREE.Mesh(new THREE.BoxGeometry(.072, .008, .012), rubberMat);
            slot.position.y = .035;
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
            baseY,
            baseZ,
            barLength,
            yOffset: 0,
            velocity: 0,
            glow: 0,
            vibPhase: 0
        });
    });

    function refreshBarMaterials(instrument, labelMode) {
        requestInstrumentFrame();
        const isMetal = instrument === 'metallophone';
        bars.forEach((b) => {
            if (b.topMat.map) b.topMat.map.dispose();
            b.topMat.map = createBarTopTexture(b.note, instrument, labelMode);
            b.topMat.needsUpdate = true;

            if (isMetal) {
                b.topMat.roughness = 0.28;
                b.topMat.metalness = 0.64;
                b.sideMat.roughness = 0.30;
                b.sideMat.metalness = 0.68;
                b.sideMat.color.setHex(b.note.isSharp ? 0x262a34 : 0xd8c3a0);
            } else {
                b.topMat.roughness = 0.68;
                b.topMat.metalness = 0.06;
                b.sideMat.roughness = 0.72;
                b.sideMat.metalness = 0.05;
                b.sideMat.color.setHex(b.note.isSharp ? 0x221512 : 0x87381f);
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

    const malletAnim = { active: false, time: 0, target: new THREE.Vector3() };

    function triggerMalletAt(pos) {
        malletAnim.active = true;
        malletAnim.time = 0;
        malletAnim.target.copy(pos);
        malletGroup.visible = true;
        malletGroup.position.set(pos.x, pos.y + 0.9, pos.z + 0.45);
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
    function animateNote(index) {
        const b = bars[index];
        requestInstrumentFrame();
        b.velocity = -4.2;
        b.glow = 1.0;
        b.vibPhase = 1.0;

        const worldPos = new THREE.Vector3();
        b.group.getWorldPosition(worldPos);
        triggerMalletAt(worldPos);
    }

    const domEl = renderer.domElement;

    domEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        unlockAudio();
        const idx = hitTestBar(e.clientX, e.clientY);
        activePointers.set(e.pointerId, idx);
        if (idx !== -1) strike(idx, activePointers.size === 1);
    }, { passive: false });

    domEl.addEventListener('pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) return;
        e.preventDefault();
        const idx = hitTestBar(e.clientX, e.clientY);
        const prev = activePointers.get(e.pointerId);
        if (idx !== prev) {
            activePointers.set(e.pointerId, idx);
            if (idx !== -1) strike(idx, false);
        }
    }, { passive: false });

    function releasePointer(e) {
        activePointers.delete(e.pointerId);
    }
    domEl.addEventListener('pointerup', releasePointer);
    domEl.addEventListener('pointercancel', releasePointer);
    domEl.addEventListener('pointerleave', releasePointer);
    const clock = new THREE.Clock();

    let instrumentFrame;
    function requestInstrumentFrame() {
        if (!instrumentFrame && container.offsetWidth) instrumentFrame = requestAnimationFrame(animate);
    }
    function animate() {
        instrumentFrame = null;
        const dt = Math.min(clock.getDelta(), 0.04);
        const elapsed = clock.getElapsedTime();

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
                const emCol = new THREE.Color().setHSL(b.note.hue, 0.85, 0.55);
                b.topMat.emissive.copy(emCol);
                b.topMat.emissiveIntensity = b.glow * 0.7;
                b.sideMat.emissive.copy(emCol);
                b.sideMat.emissiveIntensity = b.glow * 0.45;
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
                    malletAnim.target.y + 0.22 + (1 - dip) * 0.85,
                    malletAnim.target.z + 0.35
                );
                malletGroup.rotation.x = -0.35 + dip * 0.42;
            }
        }

        applyPose();
        if (container.offsetWidth) {
            renderer.render(scene, camera);
            if (malletAnim.active || bars.some(b => b.glow > .005 || b.vibPhase > .01 || Math.abs(b.velocity) > .001)) requestInstrumentFrame();
        }
    }

    const frameMobile = createMobileFramer(THREE, instrumentGroup);
    for (const rack of racks) rack.stand.scale.y = shortStandScale;
    const frameWithShortStand = createMobileFramer(THREE, instrumentGroup);
    for (const rack of racks) rack.stand.scale.y = 1;
    new ResizeObserver(updateViewport).observe(container);

    function applyPose() {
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
            group.scale.z = depth;
            group.rotation.z = side * roll * Math.PI * 85 / 180;
            for (const {pin, grom} of bar.pins) {
                pin.rotation.y = release * Math.PI / 2;
                pin.position.y = .14 - .075 * release;
                grom.position.y = .12 - .04 * release;
            }
            bar.metal.emissiveIntensity = 1.6 * Math.sin(release * Math.PI) + highlight;
            if (!highlight && bar.glow <= .005) bar.topMat.emissiveIntensity = 0;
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
            if (!malletAnim.active) malletGroup.visible = false;
        }
    }

    function setFold(time) {
        foldTime = time;
        requestInstrumentFrame();
    }
    return {setFold, animateNote, refreshBarMaterials, setTheme, updateViewport};
}
