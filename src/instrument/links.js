// The cords that tie the bars of the path into one floating bridge. Each natural is tied to the
// next one at both ends, and each accidental to the two naturals it stands between.
const HEMP = 0x7d6238;

export function createLinks(THREE, bars) {
    const naturals = bars.filter(({note}) => !note.isSharp), ties = [];
    naturals.slice(1).forEach((far, i) => {
        const near = naturals[i];
        for (const end of [-1, 1]) {
            ties.push([near, .5, end * .36, far, -.5, end * .36]);
        }
    });
    for (const sharp of bars) {
        if (!sharp.note.isSharp) continue;
        for (const natural of naturals) {
            const step = natural.note.posIndex - sharp.note.posIndex;
            // From the right end of the dark bar to the left end of its neighbour.
            if (Math.abs(step) < 1) ties.push([sharp, step * .5, .5, natural, -step * .4, -.5]);
        }
    }
    const material = new THREE.MeshStandardMaterial({color: HEMP, roughness: .9});
    const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1, true), material, ties.length);
    mesh.frustumCulled = false;
    mesh.visible = false;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const turn = new THREE.Quaternion(), size = new THREE.Vector3(), matrix = new THREE.Matrix4();
    return {
        mesh,
        // `hold` runs from 1 to 0 as the cords let go. `depth` gives how thick one looks at a distance.
        tie(hold, depth) {
            mesh.visible = hold > 0;
            if (!mesh.visible) return;
            for (const bar of bars) bar.group.updateMatrixWorld();
            ties.forEach(([from, fx, fz, to, tx, tz], index) => {
                from.group.localToWorld(a.set(fx * from.barWidth, .06, fz * from.barLength));
                to.group.localToWorld(b.set(tx * to.barWidth, .06, tz * to.barLength));
                const thick = .0115 * depth((a.z + b.z) / 2) * hold;
                size.subVectors(b, a);
                const length = size.length();
                turn.setFromUnitVectors(up, size.divideScalar(length));
                matrix.compose(a.add(b).multiplyScalar(.5), turn, size.set(thick, length, thick));
                mesh.setMatrixAt(index, matrix);
            });
            mesh.instanceMatrix.needsUpdate = true;
        },
    };
}
