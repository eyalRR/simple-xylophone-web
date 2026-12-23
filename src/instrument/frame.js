import {shapedBlock, woodMap} from './finish.js';
import {halves, ease, carriage} from './fold.js';

function makeShadow(THREE) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const pen = canvas.getContext('2d');
    pen.scale(128, 64);
    const falloff = pen.createRadialGradient(1, 1, .22, 1, 1, 1);
    falloff.addColorStop(0, 'rgba(31,22,14,.73)');
    falloff.addColorStop(.7, 'rgba(40,32,21,.38)');
    falloff.addColorStop(1, 'rgba(41,47,30,0)');
    pen.fillStyle = falloff;
    pen.fillRect(0, 0, 2, 2);
    return new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false,
    });
}

export function createFrame(THREE, instrument, scene, wood, rubber, brass) {
    const shadowMaterial = makeShadow(THREE);
    function box(parent, material, size, position, radius = 0) {
        const shape = radius ? shapedBlock(THREE, ...size, radius, radius * .68) : new THREE.BoxGeometry(...size);
        const mesh = new THREE.Mesh(shape, material);
        mesh.receiveShadow = size[0] > .4 && size[2] > .15;
        mesh.castShadow = radius > .06;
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
    walnut.map = woodMap(THREE, 46);
    walnut.color.setHex(0xc79575);
    const lining = new THREE.MeshStandardMaterial({color: 0x080605, roughness: .99});
    const rail = wood.clone();
    rail.map = woodMap(THREE, 15);
    rail.color.setHex(0xffdfbe);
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
        // A recessed sound box, with a continuous taper across the centre joint.
        const frontZ = 1.77 - center * .065;
        box(deck, walnut, [length, .67, 2.66], [0, -.78, -2.32], .145);
        const base = box(deck, wood, [length, .59, 3.1], [0, -.81, .25], .13);
        const vertices = base.geometry.attributes.position;
        for (let i = 0; i < vertices.count; i++) {
            const t = (vertices.getZ(i) + 1.55) / 3.1;
            vertices.setZ(i, vertices.getZ(i) - .065 * (center + vertices.getX(i)) * t);
        }
        vertices.needsUpdate = true;
        base.geometry.computeVertexNormals();
        box(deck, lining, [length - .19, .05, 2.47], [0, -.505, .015], .038);
        box(deck, walnut, [length, .413, 2.18], [0, -.23, -2.42], .12);
        box(deck, lining, [length - .4, .046, 1.32], [0, -.026, -2.34], .12);
        box(deck, rail, [length, .31, .28], [0, -.206, -3.44], .095);
        const fascia = box(deck, rail, [length, .64, .22], [0, -.794, frontZ], .074);
        fascia.rotation.y = .065;
        const binding = box(deck, walnut, [length - .042, .09, .03], [0, -.938, frontZ + .11], .014);
        binding.rotation.y = fascia.rotation.y;
        const cushions = [1.15, -.85].map(z => box(deck, rubber, [length - .08, .135, .208], [0, -.38, z], .063));
        const latchX = -side * (length / 2 - .155);
        box(deck, brass, [.285, .278, .07], [latchX, -.74, frontZ - .065 * latchX + .136], .052);
        for (const end of [-1, 1]) {
            const x = end * (length / 2 - .105);
            box(deck, wood, [.21, .45, 2.23], [x, -.26, -2.41], .086);
            const stud = new THREE.Mesh(new THREE.CylinderGeometry(.049, .069, .037, 12), trim);
            stud.position.set(x, -.023, -2.46);
            deck.add(stud);
        }

        // A pair of guide rails supports the raised black keys while they turn.
        const guides = [-2.46, -1.83].map(z =>
            box(deck, rubber, [length - .29, .11, .128], [0, .04, z], .05));
        const supports = [-1, 1].map(end =>
            box(deck, trim, [.09, 1, .11], [end * (length / 2 - .14), 0, -2.46]));
        const tray = new THREE.Group();
        const runners = [];
        if (side < 0) {
            rack.add(tray);
            box(tray, walnut, [width, .21, .68], [0, -.78, 0], .086);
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
            box(hinge, walnut, [.42, 1.98, .51], [0, -.99, 0], .12);
            box(hinge, trim, [.425, .065, .52], [0, -1.79, 0], .045);
            box(hinge, rubber, [.41, .09, .5], [0, -1.945, 0], .055);
            return hinge;
        });
        const brace = box(stand, walnut, [Math.abs(pivotX) + width / 2, .25, .32],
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
            shadow.position.set(x + .18, portrait ? -1.2 : ground, z + .35 * depth);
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
        // The path has no case. Its bars rest on the water itself.
        function show(visible) {
            rack.visible = shadow.visible = visible;
            for (const contact of contacts) contact.visible = visible;
            if (!visible) lid.visible = false;
        }
        return {pose, show, stand};
    });
    return racks;
}
