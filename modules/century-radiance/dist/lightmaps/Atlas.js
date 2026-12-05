import { lightingRequestLimits, isLightingRequestValue, bakeWorkLimits } from '../lightmass/WorkPolicy.js';
import { invalid } from '../spatial/Math.js';
export const defaultLightmapSettings = Object.freeze({ texelsPerEdge: lightingRequestLimits.texelsPerEdge[2], maxAtlasSize: lightingRequestLimits.maxAtlasSize[2], maxTexels: lightingRequestLimits.maxTexels[2] });
const padding = 2;
const generated = [[0, 0], [1, 0], [0, 1]];
const maxCharts = Math.floor(bakeWorkLimits.resultSamples / 3);
function normalizeUV(input) {
    if (!Array.isArray(input) || input.length !== 3 || input.some(p => !Array.isArray(p) || p.length !== 2 || p.some(v => !Number.isFinite(v) || v < 0 || v > 1)))
        return null;
    const xs = input.map(p => p[0]), ys = input.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    if (w <= 1e-8 || h <= 1e-8)
        return null;
    const uv = input.map(p => [(p[0] - x) / w, (p[1] - y) / h]);
    const [a, b, c] = uv;
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-5)
        return null;
    return uv;
}
function barycentric(uv, x, y) {
    const [a, b, c] = uv, det = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / det, w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / det, u = 1 - v - w;
    if (Math.min(u, v, w) < -1e-9)
        return null;
    const clamped = [Math.max(0, u), Math.max(0, v), Math.max(0, w)], sum = clamped.reduce((n, t) => n + t, 0);
    return [clamped[0] / sum, clamped[1] / sum, clamped[2] / sum];
}
function collectCharts(scene, sourceUV) {
    const pending = [];
    let visited = 0;
    for (const id of scene.listPrimitiveIds().sort()) {
        const primitive = scene.getPrimitive(id);
        if (primitive.mobility === 'Movable' || primitive.receiveIndirect === false)
            continue;
        for (let t = 0; t < scene.getTriangleCount(id); t++) {
            if (++visited > 100000)
                invalid('Lightmap triangle enumeration budget exceeded');
            const area = scene.getWorldTriangle(id, t).area;
            if (!Number.isFinite(area))
                invalid('Invalid surface area');
            if (area <= 0)
                continue;
            const uv = normalizeUV(sourceUV[id]?.[t]);
            pending.push({ primitiveId: id, triangle: t, uv: uv ?? generated, supplied: uv !== null });
            if (pending.length > maxCharts)
                invalid('Lightmap chart result budget exceeded');
        }
    }
    return pending;
}
function atlasDimensions(charts, n) {
    const tile = n + padding * 2, cols = Math.ceil(Math.sqrt(charts));
    return { tile, cols, width: cols * tile, height: Math.ceil(charts / cols) * tile };
}
/** Select a viable atlas without allocating pixels or transport targets during preparation. */
export function prepareAtlasSettings(scene, sourceUV, textureSize, preferredSamples, minimumRaySamples) {
    const charts = collectCharts(scene, sourceUV);
    if (!charts.length)
        return null;
    const supplied = charts.filter(chart => chart.supplied).length;
    const maxSide = Math.min(textureSize, lightingRequestLimits.maxAtlasSize[1]);
    const [minimum] = lightingRequestLimits.texelsPerEdge;
    for (let n = defaultLightmapSettings.texelsPerEdge; n >= minimum; n--) {
        const { width, height } = atlasDimensions(charts.length, n);
        const maxTexels = width * height;
        // Generated charts cover a triangular grid. Authored charts may cover more.
        const triangleSamples = n * (n + 1) / 2;
        const samples = charts.length * triangleSamples + (n > minimum ? supplied * (n * n - triangleSamples) : 0);
        const limit = n === minimum ? minimumRaySamples : preferredSamples;
        const maxAtlasSize = Math.max(width, height, lightingRequestLimits.maxAtlasSize[0]);
        if (maxAtlasSize <= maxSide && maxTexels <= lightingRequestLimits.maxTexels[1] && samples <= limit) {
            return { settings: { texelsPerEdge: n, maxAtlasSize, maxTexels }, samples };
        }
    }
    invalid('Lightmap charts cannot fit the supported atlas and transport capacity');
}
export function planAtlas(scene, settings = defaultLightmapSettings, sourceUV = {}) {
    const n = settings.texelsPerEdge, limit = settings.maxAtlasSize, budget = settings.maxTexels;
    if (!isLightingRequestValue('texelsPerEdge', n) || !isLightingRequestValue('maxAtlasSize', limit) || !isLightingRequestValue('maxTexels', budget))
        invalid('Invalid lightmap budget');
    const pending = collectCharts(scene, sourceUV);
    if (!pending.length)
        invalid('No lightmap surfaces');
    const { tile, cols, width, height } = atlasDimensions(pending.length, n);
    if (width > limit || height > limit || width * height > budget)
        invalid('Lightmap atlas size budget exceeded');
    const charts = [], targets = [], pixels = [], owners = new Array(width * height).fill(-1);
    for (const [index, entry] of pending.entries()) {
        const x = index % cols * tile, y = Math.floor(index / cols) * tile;
        let uv = entry.uv, supplied = entry.supplied;
        let covered = [];
        const raster = () => { covered = []; for (let j = 0; j < n; j++)
            for (let i = 0; i < n; i++) {
                const b = barycentric(uv, i / (n - 1), j / (n - 1));
                if (b)
                    covered.push({ i, j, b });
            } };
        raster();
        if (covered.length < 3) {
            uv = generated;
            supplied = false;
            raster();
        }
        const first = targets.length;
        for (const p of covered) {
            targets.push({ primitiveId: entry.primitiveId, triangle: entry.triangle, barycentric: p.b });
            pixels.push((y + padding + p.j) * width + x + padding + p.i);
            if (targets.length > bakeWorkLimits.resultSamples)
                invalid(`Lightmap covered texel result budget exceeded (${bakeWorkLimits.resultSamples})`);
        }
        // Multi-source breadth-first dilation remains confined to this chart's tile.
        const local = new Int32Array(tile * tile).fill(-1), queue = [];
        for (const [k, p] of covered.entries()) {
            const slot = (p.j + padding) * tile + p.i + padding;
            local[slot] = first + k;
            queue.push(slot);
        }
        for (let head = 0; head < queue.length; head++) {
            const slot = queue[head], i = slot % tile, j = Math.floor(slot / tile);
            for (const next of [i > 0 ? slot - 1 : -1, i < tile - 1 ? slot + 1 : -1, j > 0 ? slot - tile : -1, j < tile - 1 ? slot + tile : -1])
                if (next >= 0 && local[next] === -1) {
                    local[next] = local[slot];
                    queue.push(next);
                }
        }
        for (let j = 0; j < tile; j++)
            for (let i = 0; i < tile; i++)
                owners[(y + j) * width + x + i] = local[j * tile + i];
        charts.push({ primitiveId: entry.primitiveId, triangle: entry.triangle, x, y, size: tile, supplied, uv: uv.map(p => [(x + padding + 0.5 + p[0] * (n - 1)) / width, (y + padding + 0.5 + p[1] * (n - 1)) / height]) });
    }
    return { layout: { width, height, charts }, targets, pixels, owners };
}
export function assembleAtlas(plan, samples) {
    if (samples.length !== plan.targets.length)
        invalid('Lightmap sample count mismatch');
    const direct = new Array(plan.owners.length * 4).fill(0), indirect = direct.slice();
    const stationaryVisibility = samples[0]?.stationaryVisibility ? direct.slice() : undefined;
    for (const [i, target] of plan.targets.entries()) {
        const s = samples[i];
        if (s.primitiveId !== target.primitiveId || s.triangle !== target.triangle || s.barycentric.some((v, k) => Math.abs(v - target.barycentric[k]) > 1e-9))
            invalid('Lightmap sample identity mismatch');
        for (const v of [...s.direct, ...s.indirect])
            if (!Number.isFinite(v) || v < 0 || v > 65504)
                invalid('Lightmap energy exceeds finite HDR range');
        if (stationaryVisibility ? (!Array.isArray(s.stationaryVisibility) || s.stationaryVisibility.length !== 4 || s.stationaryVisibility.some(v => v !== 0 && v !== 1)) : s.stationaryVisibility !== undefined)
            invalid('Invalid stationary shadow sample');
    }
    for (const [i, owner] of plan.owners.entries())
        if (owner >= 0) {
            const s = samples[owner];
            for (let k = 0; k < 3; k++) {
                direct[i * 4 + k] = s.direct[k];
                indirect[i * 4 + k] = s.indirect[k];
            }
            direct[i * 4 + 3] = indirect[i * 4 + 3] = 1;
            if (stationaryVisibility)
                for (let k = 0; k < 4; k++)
                    stationaryVisibility[i * 4 + k] = s.stationaryVisibility[k];
        }
    return { direct, indirect, ...(stationaryVisibility ? { stationaryVisibility } : {}) };
}
//# sourceMappingURL=Atlas.js.map