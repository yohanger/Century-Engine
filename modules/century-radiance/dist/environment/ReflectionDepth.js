import { SceneRegistry } from '../scene/SceneRegistry.js';
import { cubeDirection } from './Environment.js';
import { invalid } from '../spatial/Math.js';
export const reflectionDepthSize = 32;
export const reflectionDepthFar = 100;
/** Static visibility from capture origin. No queries are performed during consumption. */
export function buildReflectionDepths(scene, descriptors) {
    if (descriptors.length > 4)
        invalid('Reflection depth budget exceeded');
    const snapshot = scene.createStaticSnapshot();
    if (snapshot.primitives.length > 4096)
        invalid('Reflection depth primitive budget exceeded');
    const source = SceneRegistry.fromStaticSnapshot(snapshot), result = new Map(), size = reflectionDepthSize;
    try {
        for (const c of descriptors) {
            const distances = new Float32Array(6 * size * size);
            for (let f = 0; f < 6; f++)
                for (let y = 0; y < size; y++)
                    for (let x = 0; x < size; x++) {
                        const d = cubeDirection(f, 2 * (x + .5) / size - 1, 2 * (y + .5) / size - 1);
                        distances[(f * size + y) * size + x] = source.raycast(c.center, d, reflectionDepthFar)?.distance ?? reflectionDepthFar;
                    }
            result.set(c.id, { size, distances });
        }
        return result;
    }
    finally {
        source.dispose();
    }
}
export function captureDepthVisible(field, offset) {
    const distance = Math.hypot(...offset);
    if (distance < 1e-6)
        return true;
    const [x, y, z] = offset, a = Math.abs(x), b = Math.abs(y), c = Math.abs(z), m = Math.max(a, b, c);
    let face, u, v;
    if (a === m) {
        face = x > 0 ? 0 : 1;
        u = (x > 0 ? -z : z) / a;
        v = -y / a;
    }
    else if (b === m) {
        face = y > 0 ? 2 : 3;
        u = x / b;
        v = (y > 0 ? z : -z) / b;
    }
    else {
        face = z > 0 ? 4 : 5;
        u = (z > 0 ? x : -x) / c;
        v = -y / c;
    }
    const n = field.size, ix = Math.max(0, Math.min(n - 1, Math.floor((u + 1) * n * .5))), iy = Math.max(0, Math.min(n - 1, Math.floor((v + 1) * n * .5))), depth = field.distances[(face * n + iy) * n + ix];
    return distance <= depth + .04 + depth * .025;
}
//# sourceMappingURL=ReflectionDepth.js.map