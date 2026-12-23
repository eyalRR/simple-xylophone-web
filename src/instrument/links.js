// The ropes of the floating path. Two run along the bridge, under every natural, and each
// accidental is moored to the nearer one by a short rope in line with the bar itself.
const HEMP = 0x7d6238;
const STRANDS = 4;
const SLACK = 1.03;

export function createLinks(THREE, bars) {
    const naturals = bars.filter(({note}) => !note.isSharp);
    const sharps = bars.filter(({note}) => note.isSharp);
    const material = new THREE.MeshStandardMaterial({color: HEMP, roughness: .95});
    const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1, true), material,
        ((naturals.length - 1) * 2 + sharps.length) * STRANDS);
    mesh.frustumCulled = false;
    mesh.visible = false;
    const up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(), size = new THREE.Vector3();
    const from = new THREE.Vector3(), to = new THREE.Vector3(), middle = new THREE.Vector3();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), matrix = new THREE.Matrix4();
    const lengths = [];
    let count, layout;
    const end = (out, bar, across, along) =>
        bar.group.localToWorld(out.set(across * bar.barWidth, .09, along * bar.barLength));

    // A rope keeps its length: when its ends come closer it hangs lower, and it never stretches.
    function rope(index, thick) {
        const span = from.distanceTo(to);
        lengths[index] ??= span * SLACK;
        const sag = Math.sqrt(Math.max(0, .375 * span * (lengths[index] - span)));
        const at = (out, t) => {
            out.lerpVectors(from, to, t);
            out.y -= 4 * sag * t * (1 - t);
        };
        for (let i = 0; i < STRANDS; i++) {
            at(a, i / STRANDS);
            at(b, (i + 1) / STRANDS);
            size.subVectors(b, a);
            const length = size.length();
            turn.setFromUnitVectors(up, size.divideScalar(length));
            matrix.compose(a.add(b).multiplyScalar(.5), turn, size.set(thick, length * 1.04, thick));
            mesh.setMatrixAt(count++, matrix);
        }
    }

    return {
        mesh,
        // `hold` runs from 1 to 0 as the ropes let go. `depth` gives how thick one looks at a distance.
        tie(hold, depth, path) {
            mesh.visible = hold > 0;
            if (!mesh.visible) return;
            if (layout !== path) lengths.length = 0;
            layout = path;
            count = 0;
            let index = 0;
            for (const bar of bars) bar.group.updateMatrixWorld();
            for (let i = 1; i < naturals.length; i++) for (const side of [-1, 1]) {
                end(from, naturals[i - 1], .5, side * .4);
                end(to, naturals[i], -.5, side * .4);
                rope(index++, .012 * depth(from.z) * hold);
            }
            for (const sharp of sharps) {
                const near = naturals.filter(({note}) => Math.abs(note.posIndex - sharp.note.posIndex) < 1);
                end(from, sharp, 0, .49);
                end(to, near[0], .5, -.4);
                to.lerp(end(middle, near[1], -.5, -.4), .5);
                rope(index++, .012 * depth(from.z) * hold);
            }
            mesh.instanceMatrix.needsUpdate = true;
        },
    };
}
