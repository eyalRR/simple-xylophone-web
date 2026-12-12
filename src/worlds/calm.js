const viewpoints = [
        [0, 0, 0],
        [0.24, -0.04, -1.25],
        [-0.1, 0.08, -2.8],
    ],
    clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

function loadScript(url) {
    return new Promise((resolve, reject) => {
        let script = document.createElement('script');
        script.src = url;
        script.onload = () => {
            script.remove();
            resolve();
        };
        script.onerror = () => {
            script.remove();
            reject(new Error('Could not load ' + url));
        };
        document.head.append(script);
    });
}

function mountValley(root, reducedMotion, pauseMotion) {
    let THREE = window.THREE;
    if (!THREE) return;
    let viewport = root.querySelector('#valley'),
        stops = root.querySelector('.calm-stops'),
        buttons = [...stops.querySelectorAll('button')],
        controller = new AbortController(),
        { signal } = controller,
        renderer,
        frame,
        observer,
        scene = new THREE.Scene(),
        camera = new THREE.PerspectiveCamera(46, 1, 0.05, 80),
        target = new THREE.Vector3(),
        yaw = 0,
        pitch = 0,
        pointer,
        lastTime = 0,
        loader = new THREE.TextureLoader(),
        textures = [];
    function loadTexture(name) {
        return new Promise((resolve, reject) => {
            textures.push(
                loader.load(
                    window.lakeTextures?.[name] ?? './assets/landscapes/' + name + '.webp',
                    resolve,
                    undefined,
                    reject,
                ),
            );
        });
    }
    function dispose() {
        if (!signal.aborted) {
            controller.abort();
            observer?.disconnect();
            cancelAnimationFrame(frame);
            stops.hidden = viewport.hidden = true;
            pauseMotion(false);
            scene.traverse((object) => {
                if (object.isMesh) {
                    object.geometry.dispose();
                    object.material.dispose();
                }
            });
            textures.forEach((object) => object.dispose());
            renderer?.domElement.remove();
            renderer?.dispose();
            renderer?.forceContextLoss();
        }
    }
    async function initialize() {
        await Promise.all([
            !THREE.GLTFLoader && loadScript('./vendor/GLTFLoader-r128.js'),
            location.protocol === 'file:' && !window.lakeTextures && loadScript('./lake-textures.js'),
        ]);
        if (signal.aborted) return;
        let [lake, grove, bank] = await Promise.all([
            loadTexture('bamboo-lake'),
            loadTexture('bamboo-grove'),
            new THREE.GLTFLoader().loadAsync(
                window.lakeTextures?.bank ?? './assets/landscapes/bamboo-bank.glb',
            ),
        ]);
        if (signal.aborted) return;
        renderer = new THREE.WebGLRenderer({
            alpha: false,
            antialias: true,
        });
        renderer.domElement.addEventListener('webglcontextlost', dispose, {signal});
        viewport.append(renderer.domElement);
        let sunlight = new THREE.DirectionalLight(16773061, 2.1);
        sunlight.position.set(4, 6, -2);
        scene.add(bank.scene, sunlight, new THREE.HemisphereLight(16776167, 8951404, 1.65));
        let banks = [bank.scene.getObjectByName('West'), bank.scene.getObjectByName('East')],
            time = {
                value: 0,
            },
            background = new THREE.Mesh(
                new THREE.PlaneGeometry(1, 1),
                new THREE.ShaderMaterial({
                    uniforms: {
                        lake: {
                            value: lake,
                        },
                        time,
                    },
                    vertexShader: `
                varying vec2 coords;
                void main() {
                    coords = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
                }`,
                    fragmentShader: `
                uniform sampler2D lake;
                uniform float time;
                varying vec2 coords;
                void main() {
                    vec2 p = coords;
                    float water = 1. - smoothstep(.08, .46, p.y);
                    float wave = sin(p.y * 195. + time + sin(p.x * 24. + time * .44));
                    p.y += .0018 * water * wave;
                    gl_FragColor = texture2D(lake, p);
                }`,
                }),
            );
        background.position.z = -40;
        scene.add(background);
        function createGrove(side, depth, height, edge, rise) {
            let mesh = new THREE.Mesh(
                new THREE.PlaneGeometry(1, 1, 1, 4),
                new THREE.MeshBasicMaterial({
                    map: grove,
                    transparent: true,
                    depthWrite: false,
                }),
            );
            mesh.scale.set((side * height) / 1.5, height, 1);
            mesh.position.set(0, rise, -depth);
            mesh.userData = {
                edge: side * edge,
                height,
                rise,
            };
            scene.add(mesh);
            return mesh;
        }
        let groves = [
            createGrove(1, 3.5, 4.6, 1.09, 0.5),
            createGrove(-1, 3.9, 5.4, 1.05, 0.55),
            createGrove(1, 6, 7.4, 1.55, 1.15),
            createGrove(-1, 6.5, 8, 1.48, 1.3),
        ];
        function resize() {
            let viewportWidth = viewport.clientWidth,
                height = viewport.clientHeight;
            if (!viewportWidth || !height) return;
            renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, 1440 / Math.max(viewportWidth, height)));
            renderer.setSize(viewportWidth, height, false);
            camera.aspect = viewportWidth / height;
            camera.fov = Math.min(54, 80 / camera.aspect);
            camera.updateProjectionMatrix();
            let halfHeight = Math.tan((camera.fov * Math.PI) / 360),
                halfWidth = halfHeight * camera.aspect;
            banks.forEach((h, rA) => {
                h.position.x = (rA ? 1 : -1) * 3.8 * halfWidth;
                h.scale.x = Math.min(1, halfWidth * 1.45);
                h.scale.y = halfHeight / 0.5;
            });
            let size = Math.max(halfHeight, halfWidth / 1.777) * 102;
            background.scale.set(size * 1.777, size, 1);
            background.position.x = -Math.max(0, 0.14 * background.scale.x - 12 * halfWidth);
            for (let mesh of groves) {
                let { edge, height, rise } = mesh.userData,
                    width = Math.min(height / 1.5, -mesh.position.z * halfWidth * 1.02),
                    visibleHeight = Math.min(height, width * 2.8),
                    vertices = mesh.geometry.attributes.position;
                for (let sA = 0; sA < 4; sA++) {
                    let UA = 0.5 - (sA * 0.25 * visibleHeight) / height;
                    vertices.setY(sA * 2, UA);
                    vertices.setY(sA * 2 + 1, UA);
                }
                vertices.needsUpdate = true;
                mesh.position.y = Math.min(rise, height * 0.5 - halfHeight * -mesh.position.z * 1.2);
                mesh.scale.x = Math.sign(edge) * width;
                mesh.position.x = mesh.scale.x / 2 + edge * mesh.position.z * halfWidth;
            }
            render();
        }
        function render() {
            if (!(signal.aborted || document.hidden)) {
                for (let groveMesh of groves)
                    groveMesh.material.opacity = THREE.MathUtils.smoothstep(
                        camera.position.z - groveMesh.position.z,
                        1.25,
                        3.3,
                    );
                camera.rotation.set(pitch, yaw, 0, 'YXZ');
                renderer.render(scene, camera);
            }
        }
        function tick(now) {
            frame = null;
            if (document.hidden || signal.aborted) return;
            let elapsed = Math.min(0.08, (now - lastTime) / 1e3);
            if (elapsed >= 0.03 || reducedMotion.matches) {
                lastTime = now;
                if (!reducedMotion.matches) {
                    time.value += elapsed * 0.9;
                }
                camera.position.lerp(target, reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed * 3));
                render();
            }
            if (!reducedMotion.matches) {
                frame = requestAnimationFrame(tick);
            }
        }
        function restart() {
            cancelAnimationFrame(frame);
            lastTime = 0;
            tick(performance.now());
        }
        function selectStop(index) {
            target.fromArray(viewpoints[index]);
            buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
            restart();
        }
        function rotate(dx, dy) {
            yaw = clamp(yaw + dx, 0.085);
            pitch = clamp(pitch + dy, 0.055);
            render();
        }
        buttons.forEach((event, J) =>
            event.addEventListener('click', () => selectStop(J), {signal}),
        );
        viewport.addEventListener(
            'pointerdown',
            (event) => {
                viewport.setPointerCapture(event.pointerId);
                pointer = event;
            },
            {signal},
        );
        viewport.addEventListener(
            'pointermove',
            (event) => {
                if (pointer?.pointerId === event.pointerId) {
                    rotate(
                        (event.clientX - pointer.clientX) * 0.001,
                        (event.clientY - pointer.clientY) * 0.001,
                    );
                    pointer = event;
                }
            },
            {signal},
        );
        viewport.addEventListener(
            'lostpointercapture',
            () => {
                pointer = null;
            },
            {signal},
        );
        document.addEventListener(
            'keydown',
            (event) => {
                let J = {
                    ArrowLeft: [0.02, 0],
                    ArrowRight: [-0.02, 0],
                    ArrowUp: [0, 0.02],
                    ArrowDown: [0, -0.02],
                }[event.key];
                if (J) {
                    event.preventDefault();
                    rotate(...J);
                }
            },
            {signal},
        );
        document.addEventListener('visibilitychange', restart, {signal});
        reducedMotion.addEventListener('change', restart, {signal});
        stops.hidden = viewport.hidden = false;
        pauseMotion(true);
        observer = new ResizeObserver(resize);
        observer.observe(viewport);
        resize();
        selectStop(0);
    }
    initialize().catch(dispose);
    return {
        dispose,
    };
}

function bindShake(root, enter) {
    let checkbox = root.querySelector('#calm-shake'),
        status = root.querySelector('[role=status]'),
        motion = window.DeviceMotionEvent;
    checkbox.parentElement.hidden = !window.isSecureContext || !motion;
    let previous, count, cooldown, timeout;
    function sample(event) {
        let { x, y, z } = event.acceleration ?? {};
        if (![x, y, z].every(Number.isFinite)) return;
        clearTimeout(timeout);
        let now = performance.now();
        if (now < cooldown || Math.hypot(x, y, z) < 15 || (previous && now - previous.time < 75)) return;
        count =
            previous && now - previous.time < 350 && x * previous.x + y * previous.y + z * previous.z < -120
                ? count + 1
                : 1;
        previous = {
            x,
            y,
            z,
            time: now,
        };
        if (count >= 3) {
            previous = null;
            cooldown = now + 2e3;
            enter();
        }
    }
    function stop() {
        clearTimeout(timeout);
        window.removeEventListener('devicemotion', sample);
        previous = null;
    }
    function unavailable() {
        stop();
        checkbox.checked = false;
        status.textContent = 'ניעור אינו זמין. אפשר להיכנס בכפתור או בנגינה.';
    }
    function start() {
        stop();
        if (!(
            !checkbox.checked ||
            checkbox.disabled ||
            !root.hidden ||
            document.hidden ||
            document.getElementById('record-toggle').dataset.mode !== 'idle'
        )) {
            cooldown = performance.now() + 1500;
            window.addEventListener('devicemotion', sample);
            timeout = setTimeout(unavailable, 5e3);
        }
    }
    checkbox.addEventListener('change', async () => {
        status.textContent = '';
        if (!checkbox.checked) return stop();
        checkbox.disabled = true;
        try {
            if (motion.requestPermission && (await motion.requestPermission()) !== 'granted') {
                unavailable();
            }
        } catch {
            unavailable();
        } finally {
            checkbox.disabled = false;
            start();
        }
    });
    document.addEventListener('visibilitychange', start);
    return {
        start,
        stop,
    };
}
const melody = ['C4', 'G4', 'E4', 'C4'];
export function initCalm({ instrument, transport, worlds, setAmbience, getWorld, hasSound }) {
    let root = document.getElementById('calm'),
        area = document.getElementById('instrument-area'),
        enterButton = document.getElementById('calm-enter'),
        exitButton = document.getElementById('calm-exit'),
        code = document.getElementById('calm-code'),
        record = document.getElementById('record-toggle'),
        picker = document.getElementById('world-dialog'),
        reducedMotion = matchMedia('(prefers-reduced-motion: reduce)'),
        progress = 0,
        started,
        returnFocus,
        previousSound,
        valley,
        frame,
        phase = 0;
    function reset() {
        progress = 0;
    }
    function canEnter() {
        return (
            root.hidden &&
            !document.hidden &&
            record.dataset.mode === 'idle' &&
            !document.querySelector('dialog[open]')
        );
    }
    function listen(note, separate) {
        if (!separate || !code.checked || !canEnter()) return reset();
        let now = performance.now();
        if (now - started > 5e3 || melody[progress] !== note) {
            reset();
        }
        if (!progress) {
            started = now;
        }
        if (melody[progress] === note) {
            progress++;
        }
        if (progress === melody.length) {
            enter();
        }
    }
    let bars = [...area.querySelectorAll('.compact-bar')];
    function transition(leaving) {
        cancelAnimationFrame(frame);
        area.classList.remove('departed');
        let from = phase,
            to = Number(leaving),
            start = performance.now();
        function animate(now) {
            let fraction = reducedMotion.matches ? 1 : Math.min(1, (now - start) / 1200);
            phase = from + (to - from) * fraction;
            area.style.opacity = String(1 - phase * phase);
            instrument.liftBars(phase);
            for (let bar of bars) {
                let rise = Math.max(0, phase * 1.6 - Number(bar.dataset.index) * 0.025);
                bar.style.transform = phase
                    ? 'translateY(-' + rise * rise * 55 + 'px) rotate(' + rise * 12 + 'deg)'
                    : '';
            }
            if (fraction < 1) {
                frame = requestAnimationFrame(animate);
            } else {
                if (leaving) {
                    area.classList.add('departed');
                } else {
                    area.style.opacity = '';
                }
            }
        }
        animate(start);
    }
    function enter() {
        if (root.hidden && record.dataset.mode !== 'capturing') {
            reset();
            returnFocus = picker.open ? document.getElementById('world-picker') : document.activeElement;
            if (picker.open) {
                picker.close();
            }
            previousSound = hasSound();
            transport.stop();
            root.hidden = false;
            document.body.classList.add('relaxing');
            area.inert = true;
            exitButton.focus({
                preventScroll: true,
            });
            transition(true);
            shake.stop();
            if (getWorld() === 'bamboo') {
                valley = mountValley(root, reducedMotion, (event) => worlds.pauseMotion(event));
            }
        }
    }
    function exit() {
        if (!root.hidden) {
            valley?.dispose();
            valley = null;
            if (previousSound !== hasSound()) {
                setAmbience(previousSound);
            }
            root.querySelector('details').open = false;
            root.hidden = true;
            document.body.classList.remove('relaxing');
            area.inert = false;
            transition(false);
            instrument.resize();
            returnFocus?.focus({
                preventScroll: true,
            });
            shake.start();
        }
    }
    let shake = bindShake(root, () => {
        if (canEnter()) {
            enter();
        }
    });
    function sync() {
        reset();
        shake.start();
        enterButton.disabled = record.dataset.mode === 'capturing';
        enterButton.querySelector('strong').textContent = enterButton.disabled
            ? 'יש לסיים הקלטה'
            : 'כניסה לנוף';
        enterButton.querySelector('small').hidden = enterButton.disabled || !code.checked;
    }
    new MutationObserver(sync).observe(record, {
        attributes: true,
        attributeFilter: ['data-mode'],
    });
    code.addEventListener('change', sync);
    document.addEventListener('visibilitychange', reset);
    document.addEventListener(
        'click',
        (event) => {
            if (!area.contains(event.target)) {
                reset();
            }
        },
        true,
    );
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !root.hidden) {
            exit();
        }
    });
    enterButton.addEventListener('click', enter);
    exitButton.addEventListener('click', exit);
    document.getElementById('calm-sound').addEventListener('click', () => setAmbience(!hasSound()));
    return {
        listen,
        get active() {
            return !root.hidden;
        },
    };
}
