import { SceneRegistry } from '../scene/SceneRegistry.js';
import { classifyVolume, planVolume, probePoint, volumeStencil } from '../indirect/Volume.js';
import { invalid } from '../spatial/Math.js';
const directions = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
/** A bounded visibility field independent of radiance and camera; all rays use a static snapshot. */
export async function buildEnvironmentVisibility(scene, settings, checkpoint = async () => { }) {
    const revision = scene.getStaticRevision(), layout = planVolume(settings), snapshot = scene.createStaticSnapshot();
    if (snapshot.primitives.length > 4096)
        invalid('Environment visibility primitive budget exceeded');
    const staticScene = SceneRegistry.fromStaticSnapshot(snapshot);
    try {
        const masks = await classifyVolume(staticScene, layout, checkpoint), coefficients = new Float32Array(layout.probes * 6), surfaces = new Map();
        let rays = 0;
        for (let i = 0; i < layout.probes; i++) {
            if (masks.usable[i]) {
                const point = probePoint(layout, i);
                for (const [k, d] of directions.entries()) {
                    coefficients[i * 6 + k] = staticScene.raycast(point, d) ? 0 : 1;
                    rays++;
                }
            }
            if (i % 128 === 0)
                await checkpoint();
        }
        for (const primitive of snapshot.primitives) {
            const b = staticScene.getPrimitiveBounds(primitive.id);
            const center = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2];
            const values = directions.map((d, k) => { const axis = k % 3, p = [...center]; p[axis] = (k < 3 ? b[axis + 3] + 1e-4 : b[axis] - 1e-4); rays++; return staticScene.raycast(p, d) ? 0 : 1; });
            surfaces.set(primitive.id, values);
            if (surfaces.size % 128 === 0)
                await checkpoint();
        }
        if (scene.getStaticRevision() !== revision)
            invalid('Environment visibility became stale');
        return { revision, layout, ...masks, coefficients, surfaces, rays };
    }
    finally {
        staticScene.dispose();
    }
}
export function sampleEnvironmentVisibility(field, scene, id) {
    const zero = [0, 0, 0, 0, 0, 0];
    if (!field || field.revision !== scene.getStaticRevision())
        return zero;
    const primitive = scene.getPrimitive(id), b = scene.getPrimitiveBounds(id);
    if (!primitive || !b)
        return zero;
    if (primitive.mobility !== 'Movable')
        return field.surfaces.get(id) ?? zero;
    const stencil = volumeStencil(field, [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]);
    if (!stencil?.safe)
        return zero;
    const out = [0, 0, 0, 0, 0, 0];
    for (const [i, p] of stencil.probes.entries())
        for (let k = 0; k < 6; k++)
            out[k] = out[k] + stencil.weights[i] * field.coefficients[p * 6 + k];
    return out;
}
//# sourceMappingURL=Visibility.js.map