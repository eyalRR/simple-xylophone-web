import {halves, ease, carriage} from './fold.js';

function makeShadow(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const pen = canvas.getContext('2d');
    pen.scale(128, 64);
    const falloff = pen.createRadialGradient(1, 1, .22, 1, 1, 1);
    falloff.addColorStop(0, 'rgba(41,48,31,.60)');
    falloff.addColorStop(.7, 'rgba(43,47,32,.33)');
    falloff.addColorStop(1, 'rgba(41,47,30,0)');
    pen.fillStyle = falloff;
    pen.fillRect(0, 0, 2, 2);
    return new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false,
    });
}

export function createFrame(THREE, instrument, scene, wood, rubber, brass) {
    const shadowMaterial = makeShadow(THREE);
    function box(parent, material, size, position) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
        mesh.position.set(...position);
        parent.add(mesh);
        return mesh;
    }
    function shade(parent, width, depth) {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), shadowMaterial);
        mesh.rotation.x = -Math.PI / 2;
        parent.add(mesh);
        return mesh;
    }

    const walnut = wood.clone();
    walnut.color.setHex(0xb68c71);
    const trim = brass.clone();
    trim.metalness = .4;
    trim.emissive.setHex(0x49280e);
    const racks = halves.map(half => {
        const {side, center, width} = half;
        const rack = new THREE.Group();
        rack.position.x = center;
        instrument.add(rack);
        const deck = new THREE.Group();
        rack.add(deck);
        const length = width - .022;
        box(deck, wood, [length, .72, 2.6], [0, -.76, -2.35]);
        box(deck, wood, [length, .68, 3.1], [0, -.78, .25]);
        box(deck, wood, [length, .44, 2.2], [0, -.22, -2.42]);
        const cushions = [1.15, -.85].map(z => box(deck, rubber, [length, .12, .22], [0, -.38, z]));
        box(deck, brass, [length, .042, .045], [0, -.94, 1.81]);
        box(deck, brass, [.23, .23, .07], [-side * (length / 2 - .13), -.74, 1.82]);

        // A pair of guide rails supports the raised black keys while they turn.
        const guides = [-2.46, -1.83].map(z =>
            box(deck, trim, [length, .09, .085], [0, .04, z]));
        const supports = [-1, 1].map(end =>
            box(deck, trim, [.09, 1, .11], [end * (length / 2 - .14), 0, -2.46]));
        const tray = new THREE.Group();
        const runners = [];
        if (side < 0) {
            rack.add(tray);
            box(tray, walnut, [width, .21, .68], [0, -.78, 0]);
            box(tray, trim, [width, .044, .038], [0, -.69, .33]);
            for (const x of [-1.62, 1.62]) box(tray, trim, [.08, .12, .51], [x, -.644, 0]);
            tray.position.z = 1.38;
            for (const sign of [-1, 1]) {
                runners.push(box(tray, trim, [.115, .12, 1.16], [sign * 2.64, -.83, -.85]));
            }
        }

        const stand = new THREE.Group();
        stand.position.y = -1.1;
        rack.add(stand);
        const pivotX = side * 6.5 - center;
        const legs = [-2.55, 1.1].map(z => {
            const hinge = new THREE.Group();
            hinge.position.set(pivotX, 0, z);
            stand.add(hinge);
            box(hinge, wood, [.38, 1.98, .52], [0, -.99, 0]);
            box(hinge, brass, [.39, .08, .53], [0, -1.79, 0]);
            return hinge;
        });
        const brace = box(stand, wood, [Math.abs(pivotX) + width / 2, .25, .32],
            [(pivotX - side * width / 2) / 2, -1.29, -2.55]);

        // Keep the moving shadows and shutter out of the static camera fit.
        const shadow = shade(scene, width * 1.55, 7.2);
        const contacts = legs.map(() => shade(scene, 1.86, 1.06));
        const lid = new THREE.Group();
        scene.add(lid);
        lid.visible = false;
        const slats = Array.from({length: 14}, (_, i) => {
            const slat = box(lid, i % 2 ? walnut : wood, [length, .095, .54], [0, 0, 0]);
            if (i === 0 || i === 13) box(slat, trim, [length, .018, .085], [0, .055, 0]);
            for (const end of [-1, 1]) box(slat, trim, [.046, .016, .54], [end * (length / 2 - .12), .055, 0]);
            return slat;
        });

        const front = box(lid, walnut, [length, 1, .14], [0, 0, 3.42]);
        const crest = new THREE.Group();
        lid.add(crest);
        box(crest, walnut, [1.62, .09, 1.42], [0, 0, 0]);
        for (let i = 0; i < 4; i++) {
            box(crest, trim, [.17, .065, 1.06 - i * .16], [(i - 1.5) * .305, .069, 0]);
        }
        crest.rotation.y = .19;
        crest.position.set(0, 1.96, -.28);
        function pose(t, state, portrait, extent, height) {
            const position = carriage(half, state, portrait, extent);
            const {x, z, depth, span} = position;
            rack.position.set(x, 0, z);
            rack.scale.z = depth;
            deck.scale.x = span;
            for (const cushion of cushions) cushion.position.y = -.38 + ease(t, 1.37, 1.68) * .12;
            for (const guide of guides) guide.position.y = .045 + ease(t, .88, 1.16) * .72;
            for (const support of supports) {
                support.scale.y = guides[0].position.y;
                support.position.y = support.scale.y / 2;
            }
            const drawer = ease(t, .21, .74);
            tray.position.z = 1.38 + drawer * 1.58;
            for (const runner of runners) runner.visible = drawer > 0;
            tray.scale.x = span;
            stand.scale.y = height;
            stand.visible = !portrait;
            const tuck = state.retract;
            const ground = -1.1 - 1.98 * height;
            shadow.position.set(x - .1, portrait ? -1.2 : ground, z - .48 * depth);
            shadow.scale.set(span, depth, depth);
            // The sliding cross brace stows before the feet pivot under the deck.
            const stow = ease(t, 2.25, 2.56);
            brace.position.y = -1.29 + 1.25 * stow;
            brace.scale.x = span;
            brace.position.x = (pivotX - side * width / 2) / 2 * span;
            legs.forEach((leg, i) => {
                leg.position.x = pivotX * span;
                leg.rotation.z = side * (.10 - tuck * 1.65);
                leg.position.y = -.19 * tuck;
                const foot = contacts[i];
                foot.visible = !portrait && tuck < 1;
                foot.position.set(x + leg.position.x + 1.98 * Math.sin(leg.rotation.z) - .16,
                    ground + .003, z + leg.position.z - .13);
                foot.scale.setScalar(1 - tuck);
            });

            // A telescoping wooden cover rises behind each octave, then closes over the bars.
            lid.visible = portrait && t > 2.26;
            if (lid.visible) {
                lid.position.copy(rack.position);
                lid.scale.z = depth;
                const raise = ease(t, 2.26, 2.65);
                const advance = ease(t, 2.65, 3.31) * 13;
                slats.forEach((slat, i) => {
                    // Feed from the back of the case one slat at a time.
                    const step = advance - (13 - i);
                    slat.position.y = -1.4 + raise * (3.25 + Math.min(0, step) * .113);
                    slat.position.z = -3.96 + .55 * Math.max(0, step);
                });
                const lock = ease(t, 3.31, 3.47);
                front.visible = lock > 0;
                crest.visible = t > 3.11;
                front.scale.y = lock * 2.96;
                front.position.y = 1.85 - front.scale.y / 2;
                crest.scale.setScalar(ease(t, 3.11, 3.33));
                crest.position.y = 1.93 + (1 - lock) * .21;
            }
            return position;
        }
        return {pose, stand};
    });
    return racks;
}
