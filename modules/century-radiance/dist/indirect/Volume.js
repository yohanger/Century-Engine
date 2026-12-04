import { lightingRequestLimits, isLightingRequestValue } from '../lightmass/WorkPolicy.js';
import { planBakeWork } from '../lightmass/Types.js';
import { invalid, validBounds, finite } from '../spatial/Math.js';
export const defaultVolumeSettings = { bounds: [-5.5, .2, -4.5, 5.5, 3.8, 4.5], spacing: lightingRequestLimits.probeSpacing[2], maxProbes: lightingRequestLimits.maxProbes[2], maxBytes: lightingRequestLimits.volumeBytes[2] };
/** El volumen de importancia delimita receptores de sondas, no la geometría emisora u oclusora. */
export function resolveVolumeSettings(config, receiverBounds, importance) {
    let bounds = defaultVolumeSettings.bounds;
    if (importance) {
        validBounds(importance);
        bounds = [...importance];
    }
    else if (receiverBounds.length) {
        let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
        for (const b of receiverBounds) {
            validBounds(b);
            for (let i = 0; i < 3; i++) {
                lo[i] = Math.min(lo[i], b[i] - config.spacing);
                hi[i] = Math.max(hi[i], b[i + 3] + config.spacing);
            }
        }
        bounds = [...lo, ...hi];
    }
    const result = { ...config, bounds };
    validBounds(result.bounds);
    if (!isLightingRequestValue('probeSpacing', config.spacing) || !isLightingRequestValue('maxProbes', config.maxProbes) || !isLightingRequestValue('volumeBytes', config.maxBytes))
        invalid('Invalid indirect volume budget');
    return result;
}
export function planVolume(v) {
    validBounds(v.bounds);
    if (!isLightingRequestValue('probeSpacing', v.spacing) || !isLightingRequestValue('maxProbes', v.maxProbes) || !isLightingRequestValue('volumeBytes', v.maxBytes))
        invalid('Invalid indirect volume budget');
    const extent = [v.bounds[3] - v.bounds[0], v.bounds[4] - v.bounds[1], v.bounds[5] - v.bounds[2]];
    if (extent.some(n => n <= 0 || !Number.isFinite(n)))
        invalid('Invalid indirect volume extent');
    const dimensions = extent.map(n => Math.ceil(n / v.spacing) + 1);
    const probes = dimensions.reduce((a, b) => a * b, 1), cells = dimensions.reduce((a, b) => a * (b - 1), 1);
    if (!Number.isSafeInteger(probes) || probes > v.maxProbes || 49 * probes + cells > v.maxBytes)
        invalid('Indirect volume exceeds memory or probe budget');
    return { bounds: [...v.bounds], dimensions, step: extent.map((n, i) => n / (dimensions[i] - 1)), probes, cells };
}
/** Fit the grid to a transport limit while keeping the receiver region fixed. */
export function prepareVolumeSettings(receiverBounds, importance, probeLimit) {
    const initial = resolveVolumeSettings(defaultVolumeSettings, receiverBounds, importance);
    const maxProbes = Math.min(lightingRequestLimits.maxProbes[1], probeLimit);
    if (!isLightingRequestValue('maxProbes', maxProbes))
        invalid('Indirect volume cannot fit the supported transport capacity');
    const extent = initial.bounds.slice(3).map((end, i) => end - initial.bounds[i]);
    if (extent.some(n => !Number.isFinite(n) || n <= 0))
        invalid('Invalid indirect volume extent');
    const probeCount = (spacing) => extent.reduce((count, axis) => count * (Math.ceil(axis / spacing) + 1), 1);
    let spacing = initial.spacing;
    if (probeCount(spacing) > maxProbes) {
        let coarse = Math.max(...extent), fine = spacing;
        for (let i = 0; i < 32; i++) {
            const candidate = fine + (coarse - fine) / 2;
            if (probeCount(candidate) > maxProbes)
                fine = candidate;
            else
                coarse = candidate;
        }
        spacing = coarse;
    }
    const config = { ...initial, spacing, maxProbes, maxBytes: lightingRequestLimits.volumeBytes[1] };
    const layout = planVolume(config);
    return { ...config, maxProbes: layout.probes, maxBytes: 49 * layout.probes + layout.cells };
}
export function volumeTransport(settings, layout) { return planBakeWork(settings, layout.probes, 0).settings; }
export function probeIndex(l, x, y, z) { return x + l.dimensions[0] * (y + l.dimensions[1] * z); }
export function cellIndex(l, x, y, z) { return x + (l.dimensions[0] - 1) * (y + (l.dimensions[1] - 1) * z); }
export function probePoint(l, i) { const [nx, ny] = l.dimensions, x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / (nx * ny)); return [l.bounds[0] + x * l.step[0], l.bounds[1] + y * l.step[1], l.bounds[2] + z * l.step[2]]; }
export function cellCorners(l, x, y, z) { return Array.from({ length: 8 }, (_, i) => probeIndex(l, x + (i & 1), y + ((i >> 1) & 1), z + ((i >> 2) & 1))); }
export async function classifyVolume(scene, l, checkpoint) {
    const usable = Array(l.probes).fill(0), cells = Array(l.cells).fill(0), [nx, ny, nz] = l.dimensions;
    let count = 0;
    for (let z = 0; z < nz - 1; z++)
        for (let y = 0; y < ny - 1; y++)
            for (let x = 0; x < nx - 1; x++) {
                const corners = cellCorners(l, x, y, z), a = probePoint(l, corners[0]), b = probePoint(l, corners[7]);
                if (scene.queryBounds([...a, ...b]).length === 0) {
                    cells[cellIndex(l, x, y, z)] = 1;
                    for (const i of corners)
                        usable[i] = 1;
                }
                if (++count % 128 === 0)
                    await checkpoint(.05 * count / l.cells);
            }
    return { usable, cells };
}
const Y0 = 1 / Math.sqrt(4 * Math.PI), Y1 = Math.sqrt(3 / (4 * Math.PI));
export function shBasis(d) { return [Y0, Y1 * d[0], Y1 * d[1], Y1 * d[2]]; }
export function accumulateSH(c, direction, radiance, weight) { const b = shBasis(direction); for (let k = 0; k < 4; k++)
    for (let j = 0; j < 3; j++)
        c[k * 3 + j] = c[k * 3 + j] + b[k] * radiance[j] * weight; }
export function evaluateIrradiance(c, normal) { if (c.length !== 12 || !finite(c) || !finite(normal) || Math.abs(Math.hypot(...normal) - 1) > 1e-6)
    invalid('Invalid SH evaluation'); const b = shBasis(normal); return [0, 1, 2].map(j => Math.max(0, Math.PI * b[0] * c[j] + 2 * Math.PI / 3 * (b[1] * c[3 + j] + b[2] * c[6 + j] + b[3] * c[9 + j]))); }
export function volumeStencil(r, p) {
    const l = r.layout;
    if (p.length !== 3 || !finite(p) || p.some((v, i) => v < l.bounds[i] || v > l.bounds[i + 3]))
        return null;
    const q = p.map((v, i) => (v - l.bounds[i]) / l.step[i]), [x, y, z] = q.map((v, i) => Math.min(l.dimensions[i] - 2, Math.max(0, Math.floor(v))));
    const f = [q[0] - x, q[1] - y, q[2] - z].map(v => Math.max(0, Math.min(1, v))), probes = cellCorners(l, x, y, z), safe = r.cells[cellIndex(l, x, y, z)] === 1 && probes.every(i => r.usable[i] === 1);
    const weights = probes.map((_, i) => safe ? f.reduce((a, t, j) => a * ((i & (1 << j)) ? t : 1 - t), 1) : 0);
    return { bounds: [...probePoint(l, probes[0]), ...probePoint(l, probes[7])], probes, weights, safe };
}
export function interpolateVolume(r, p) {
    const stencil = volumeStencil(r, p);
    if (!stencil?.safe)
        return null;
    const out = Array(12).fill(0);
    for (const [i, k] of stencil.probes.entries())
        for (let j = 0; j < 12; j++)
            out[j] = out[j] + stencil.weights[i] * r.coefficients[k * 12 + j];
    return out;
}
//# sourceMappingURL=Volume.js.map