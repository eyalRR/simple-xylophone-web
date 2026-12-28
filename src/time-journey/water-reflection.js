// Real painterly "Window in Time" water reflections.
// Loads each era's watercolor illustration, flips it vertically into an offscreen buffer,
// clips strictly below the lake shoreline, and renders it in animated horizontal ripple strips
// that bend organically with the water and with every note struck on the instrument.

const STRIPS = 56;
const MAX_PULSES = 14;
const BUFFER_W = 800;
const BUFFER_H = 450;

function hexToRgb(hex) {
    const clean = (hex || '#ffffff').replace('#', '');
    return [
        parseInt(clean.slice(0, 2), 16) || 255,
        parseInt(clean.slice(2, 4), 16) || 255,
        parseInt(clean.slice(4, 6), 16) || 255,
    ];
}

function rgba(hex, alpha) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

export function createWaterReflection(stage, getWaterline) {
    const canvas = document.createElement('canvas');
    canvas.className = 'time-reflection';
    canvas.setAttribute('aria-hidden', 'true');
    // Lazily mounted into #world-stage only while Time Journey is active so normal
    // studio / calm / curious modes keep the exact original #world-stage DOM & canvas count.

    const ctx = canvas.getContext('2d');
    const quiet = matchMedia('(prefers-reduced-motion: reduce)');
    const ro = new ResizeObserver(resize);

    function mount() {
        if (!canvas.parentElement) {
            const motionCanvas = stage.querySelector('canvas.world-motion');
            stage.insertBefore(canvas, motionCanvas ?? null);
            ro.observe(stage);
            resize();
        }
    }

    function unmount() {
        if (canvas.parentElement) {
            ro.unobserve(stage);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            canvas.remove();
        }
    }

    // Cache of vertically-flipped offscreen canvases keyed by reflectionLayer ID
    const flippedCache = new Map();
    const loading = new Set();

    let activeEra = null;
    let prevEra = null;
    let crossfade = 1;
    let opacity = 0;
    let targetOpacity = 0;
    let souvenirColor = null;
    let pulses = [];
    let raf = 0;
    let lastTime = 0;
    let clock = 0;

    function loadLayer(layerId) {
        if (!layerId || flippedCache.has(layerId) || loading.has(layerId)) return;
        loading.add(layerId);
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
            loading.delete(layerId);
            const off = document.createElement('canvas');
            off.width = BUFFER_W;
            off.height = BUFFER_H;
            const octx = off.getContext('2d');
            // Flip vertically so the reflection mirrors the world downward into the lake
            octx.save();
            octx.translate(0, BUFFER_H);
            octx.scale(1, -1);
            if ('filter' in octx) octx.filter = 'blur(0.8px) saturate(1.12)';
            octx.drawImage(img, 0, 0, BUFFER_W, BUFFER_H);
            octx.restore();
            flippedCache.set(layerId, off);
            if (activeEra?.visualProfile?.reflectionLayer === layerId ||
                prevEra?.visualProfile?.reflectionLayer === layerId) {
                wake();
            }
        };
        img.onerror = () => { loading.delete(layerId); };
        img.src = `./assets/time-journey/reflections/${layerId}.jpg`;
    }

    function resize() {
        if (!canvas.parentElement) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, Math.round(stage.clientWidth * dpr));
        const h = Math.max(1, Math.round(stage.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            if (activeEra || opacity > 0.005) draw(0);
        }
    }

    // Strict shoreline Y coordinate in canvas pixels — never above the actual water surface
    function waterTop() {
        const line = getWaterline?.();
        const frac = typeof line === 'number' && Number.isFinite(line)
            ? Math.max(0.40, Math.min(0.75, line))
            : 0.44;
        return Math.round(canvas.height * frac);
    }

    function wake() {
        if (!raf) {
            lastTime = performance.now();
            raf = requestAnimationFrame(tick);
        }
    }

    function drawRippledImage(offscreen, w, h, top, alpha, rippleSpeed) {
        const wh = h - top;
        if (wh <= 4 || alpha <= 0.004) return;

        // Cover-fit horizontal scale while keeping generous margins for horizontal ripple shifts
        const pad = Math.max(18, w * 0.025);
        const drawW = w + pad * 2;
        const srcStripH = BUFFER_H / STRIPS;
        const dstStripH = wh / STRIPS;
        const speed = rippleSpeed ?? 0.75;

        ctx.save();
        ctx.globalAlpha = alpha;

        for (let i = 0; i < STRIPS; i++) {
            const p = i / STRIPS; // 0 at shoreline -> 1 at near foreground
            const sy = i * srcStripH;
            const dy = top + i * dstStripH;

            // Natural lake ripple: tiny near the far shore, broader rolling waves closer to us
            const amp = (1.5 + p * p * 11.5) * (w / 1280);
            let dx = quiet.matches
                ? 0
                : (Math.sin(clock * (1.8 * speed) + p * 28) * 0.62 +
                   Math.sin(clock * (1.15 * speed) - p * 46) * 0.38) * amp;

            // Local optical distortion whenever a played note's wave crosses this water strip
            if (!quiet.matches && pulses.length) {
                for (const pulse of pulses) {
                    const distY = Math.abs(dy - pulse.y);
                    const ringR = pulse.radius * 0.52;
                    const band = Math.abs(distY - ringR);
                    if (band < 28) {
                        const influence = (1 - band / 28) * pulse.life;
                        dx += Math.sin(clock * 14 + p * 60) * influence * 14 * (w / 1280);
                    }
                }
            }

            ctx.drawImage(
                offscreen,
                0, sy, BUFFER_W, srcStripH + 0.8,
                -pad + dx, dy, drawW, dstStripH + 1.0
            );
        }

        ctx.restore();
    }

    function renderEraReflection(era, w, h, top, amount) {
        if (!era || amount <= 0.004) return;
        const vp = era.visualProfile;
        const off = flippedCache.get(vp.reflectionLayer);
        if (!off) {
            loadLayer(vp.reflectionLayer);
            return;
        }

        // 1. Primary reflection merged into the lake water
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        drawRippledImage(off, w, h, top, 0.54 * amount, vp.rippleSpeed);
        ctx.restore();

        // 2. Luminous water-sheen pass so stained glass, lanterns, embers & aurora glow in water
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        drawRippledImage(off, w, h, top, 0.36 * amount, vp.rippleSpeed);
        ctx.restore();
    }

    function draw(dt) {
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const top = waterTop();
        const wh = Math.max(1, h - top);

        // Advance active note pulses first so strips can bend around them
        for (const p of pulses) {
            p.age += dt * p.speed;
            p.life = Math.max(0, 1 - p.age / p.maxAge);
            p.radius = (18 + p.age * 165) * (w / Math.max(1, stage.clientWidth));
        }
        pulses = pulses.filter(p => p.life > 0);

        if ((activeEra || prevEra) && opacity > 0.004) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, top, w, wh);
            ctx.clip();

            // Crossfade smoothly between previous era and new era reflections
            if (prevEra && crossfade < 1) {
                renderEraReflection(prevEra, w, h, top, opacity * (1 - crossfade));
            }
            if (activeEra) {
                renderEraReflection(activeEra, w, h, top, opacity * crossfade);
            }

            // Subtle horizontal water-surface sheen lines so the reflection sits IN the water
            ctx.globalCompositeOperation = 'screen';
            const sheen = ctx.createLinearGradient(0, top, 0, h);
            sheen.addColorStop(0, rgba(activeEra?.visualProfile?.atmosphereTint || '#ffffff', 0.14 * opacity));
            sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
            sheen.addColorStop(1, rgba(activeEra?.visualProfile?.atmosphereTint || '#ffffff', 0.08 * opacity));
            ctx.fillStyle = sheen;
            ctx.fillRect(0, top, w, wh);

            // Soft note-ripple light glint (subtle specular water sheen, not cartoon circles)
            for (const p of pulses) {
                const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius);
                g.addColorStop(0, rgba(p.color, 0.24 * p.life * p.reveal));
                g.addColorStop(0.55, rgba(p.color, 0.08 * p.life * p.reveal));
                g.addColorStop(1, rgba(p.color, 0));
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.ellipse(p.x, p.y, p.radius, p.radius * 0.36, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // Feather the top shoreline and bottom edge cleanly so it melts into the living water
            ctx.globalCompositeOperation = 'destination-out';
            const topFeather = Math.min(72, wh * 0.20);
            const topMask = ctx.createLinearGradient(0, top, 0, top + topFeather);
            topMask.addColorStop(0, 'rgba(0,0,0,1)');
            topMask.addColorStop(0.35, 'rgba(0,0,0,0.45)');
            topMask.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = topMask;
            ctx.fillRect(0, top, w, topFeather);

            const bottomFeather = Math.min(54, wh * 0.14);
            const botMask = ctx.createLinearGradient(0, h - bottomFeather, 0, h);
            botMask.addColorStop(0, 'rgba(0,0,0,0)');
            botMask.addColorStop(1, 'rgba(0,0,0,0.65)');
            ctx.fillStyle = botMask;
            ctx.fillRect(0, h - bottomFeather, w, bottomFeather);

            ctx.restore();
        }
    }

    function tick(now) {
        raf = 0;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        if (!quiet.matches) clock += dt;

        if (quiet.matches) {
            opacity = targetOpacity;
            crossfade = 1;
            prevEra = null;
        } else {
            opacity += (targetOpacity - opacity) * (1 - Math.exp(-dt * 2.4));
            if (Math.abs(targetOpacity - opacity) < 0.004) opacity = targetOpacity;
            if (crossfade < 1) {
                crossfade = Math.min(1, crossfade + dt * 0.9);
                if (crossfade >= 1) prevEra = null;
            }
        }

        draw(dt);

        const stillMoving = !quiet.matches && (
            opacity > 0.004 ||
            targetOpacity > 0.004 ||
            crossfade < 1 ||
            pulses.length > 0
        );
        if (stillMoving && !document.hidden) wake();
        else if (opacity === 0 && !pulses.length) {
            activeEra = null;
            prevEra = null;
            unmount();
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && (activeEra || pulses.length)) wake();
    });

    return {
        preload(eras) {
            for (const era of eras) loadLayer(era.visualProfile.reflectionLayer);
        },
        setEra(era) {
            if (era) mount();
            if (era && activeEra && era.id !== activeEra.id) {
                prevEra = activeEra;
                crossfade = quiet.matches ? 1 : 0;
            }
            activeEra = era ?? null;
            targetOpacity = era ? 1 : 0;
            if (era) {
                souvenirColor = null;
                loadLayer(era.visualProfile.reflectionLayer);
            }
            if (quiet.matches) {
                opacity = targetOpacity;
                if (era) draw(0);
                else unmount();
            } else {
                wake();
            }
        },
        triggerEntry(era) {
            mount();
            prevEra = null;
            crossfade = 1;
            activeEra = era;
            targetOpacity = 1;
            souvenirColor = null;
            loadLayer(era.visualProfile.reflectionLayer);
            if (quiet.matches) {
                opacity = 1;
                draw(0);
                return;
            }
            wake();
        },
        triggerExit(lastEra) {
            souvenirColor = lastEra?.visualProfile?.rippleColor ?? null;
            targetOpacity = 0;
            if (quiet.matches) {
                activeEra = null;
                prevEra = null;
                opacity = 0;
                unmount();
                return;
            }
            wake();
        },
        pulse(screenX, screenY, voice) {
            if (!activeEra && !souvenirColor) return;
            mount();
            const dpr = canvas.width / Math.max(1, stage.clientWidth);
            const vp = activeEra?.visualProfile;
            const color = vp?.rippleColor ?? souvenirColor;
            const reveal = vp?.rippleReveal ?? 0.75;
            const speed = vp?.rippleSpeed ?? 0.75;
            if (!activeEra && souvenirColor) souvenirColor = null;
            pulses.push({
                x: screenX * dpr,
                y: Math.max(waterTop() + 18, screenY * dpr),
                age: 0,
                maxAge: 1.5,
                life: 1,
                radius: 18,
                color,
                reveal,
                speed,
                voice,
            });
            if (pulses.length > MAX_PULSES) pulses.shift();
            wake();
        },
        dispose() {
            cancelAnimationFrame(raf);
            ro.disconnect();
            canvas.remove();
        },
    };
}
