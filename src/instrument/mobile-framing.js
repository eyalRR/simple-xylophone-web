const PITCH_ANGLES = [58, 52, 46, 40, 36, 32, 28, 24, 20];
const FRAME_X_LIMIT = .994;
const FRAME_Y_LIMIT = .96;
const KEY_X_LIMIT = .95;
export const MIN_KEY_WIDTH = .949;

export function createMobileFramer(THREE, instrument) {
    const center = new THREE.Box3().setFromObject(instrument).getCenter(new THREE.Vector3());
    const vertices = [];
    instrument.traverse(mesh => {
        if (!mesh.isMesh || mesh.material.visible === false) return;
        if (mesh.userData.playableBar) {
            const positions = mesh.geometry.getAttribute('position');
            for (let index = 0; index < positions.count; index++) {
                const point = mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(positions, index)).sub(center);
                vertices.push({point, playable: true});
            }
            return;
        }
        mesh.geometry.computeBoundingBox();
        const {min, max} = mesh.geometry.boundingBox;
        for (const x of [min.x, max.x]) {
            for (const y of [min.y, max.y]) {
                for (const z of [min.z, max.z]) {
                    // Keep each mesh's own corners. One box around the entire stand includes empty space.
                    const point = mesh.localToWorld(new THREE.Vector3(x, y, z)).sub(center);
                    vertices.push({point, playable: false});
                }
            }
        }
    });

    const views = PITCH_ANGLES.map(angle => {
        const pitch = THREE.MathUtils.degToRad(angle);
        const sin = Math.sin(pitch);
        const cos = Math.cos(pitch);
        const points = vertices.map(({point: {x, y, z}, playable}) => ({
            x, up: y * cos - z * sin, depth: y * sin + z * cos, playable,
        }));
        return {
            pitch, points,
            nearest: Math.max(...points.map(point => point.depth)),
            halfWidth: Math.max(...points.map(point => Math.abs(point.x))),
            halfHeight: Math.max(...points.map(point => Math.abs(point.up))),
        };
    });

    return (aspect, tangent) => {
        const scaleX = 1 / (aspect * tangent);
        const scaleY = 1 / tangent;
        let best;
        for (const view of views) {
            const fit = fitView(view, scaleX, scaleY);
            if (fit.keyWidth >= MIN_KEY_WIDTH) return {...fit, center};
            if (!best || fit.keyWidth > best.keyWidth) best = fit;
        }
        return {...best, center};
    };
}

function fitView(view, scaleX, scaleY) {
    let near = view.nearest + .16;
    let far = near + 2 * Math.max(view.halfWidth * scaleX, view.halfHeight * scaleY);
    for (let i = 0; i < 18; i++) {
        const distance = (near + far) / 2;
        if (projectBounds(view.points, distance, scaleX, scaleY).fits) far = distance;
        else near = distance;
    }

    const bounds = projectBounds(view.points, far, scaleX, scaleY);
    const keyCenter = (bounds.keyLeft + bounds.keyRight) / 2;
    const verticalCenter = (bounds.top + bounds.bottom) / 2;
    // Use some of the spare height to bring the back row closer to the player's thumbs.
    const lowerOffset = Math.min(.16, (bounds.bottom + FRAME_Y_LIMIT - verticalCenter) * .75);
    return {
        distance: far,
        pitch: view.pitch,
        shiftX: Math.min(bounds.maxCenter, Math.max(bounds.minCenter, keyCenter)),
        shiftY: verticalCenter + lowerOffset,
        keyWidth: (bounds.keyRight - bounds.keyLeft) / 2,
    };
}

function projectBounds(points, distance, scaleX, scaleY) {
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    let keyLeft = Infinity, keyRight = -Infinity;
    for (const point of points) {
        const depth = distance - point.depth;
        const x = point.x * scaleX / depth;
        const y = point.up * scaleY / depth;
        left = Math.min(x, left);
        right = Math.max(x, right);
        bottom = Math.min(y, bottom);
        top = Math.max(y, top);
        if (point.playable) {
            keyLeft = Math.min(x, keyLeft);
            keyRight = Math.max(x, keyRight);
        }
    }
    const minCenter = Math.max(right - FRAME_X_LIMIT, keyRight - KEY_X_LIMIT);
    const maxCenter = Math.min(left + FRAME_X_LIMIT, keyLeft + KEY_X_LIMIT);
    return {top, bottom, keyLeft, keyRight, minCenter, maxCenter,
        fits: minCenter <= maxCenter && top - bottom <= 2 * FRAME_Y_LIMIT};
}
