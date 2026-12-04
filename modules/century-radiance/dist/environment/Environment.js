import { finite, invalid, dot, sub, overlaps } from '../spatial/Math.js';
export function validateCube(c) {
    if (!Number.isSafeInteger(c.size) || c.size < 1 || c.size > 64 || c.rgb.length !== 18 * c.size * c.size || !finite(c.rgb) || c.rgb.some(v => v < 0 || v > 65504))
        invalid('Invalid bounded linear HDR cubemap');
    return { size: c.size, rgb: Array.from(c.rgb) };
}
export function validateSky(s) {
    if (typeof s.enabled !== 'boolean' || !Number.isFinite(s.intensity) || s.intensity < 0 || s.intensity > 64)
        invalid('Invalid sky light');
    if (s.mobility !== undefined && !['Static', 'Stationary', 'Movable'].includes(s.mobility))
        invalid('Invalid sky mobility');
    if (s.source !== undefined && !['CapturedScene', 'SpecifiedCubemap'].includes(s.source))
        invalid('Invalid sky source');
    if (s.lowerHemisphereBlack !== undefined && typeof s.lowerHemisphereBlack !== 'boolean')
        invalid('Invalid hemisphere flag');
    const cube = validateCube(s.cube);
    if (cube.rgb.some(v => v * s.intensity > 65504))
        invalid('Sky exceeds HDR half-float range');
    return { enabled: s.enabled, intensity: s.intensity, cube, ...(s.mobility !== undefined ? { mobility: s.mobility } : {}), ...(s.source !== undefined ? { source: s.source } : {}), ...(s.lowerHemisphereBlack !== undefined ? { lowerHemisphereBlack: s.lowerHemisphereBlack } : {}) };
}
export function cubeDirection(face, u, v) {
    if (!Number.isInteger(face) || face < 0 || face > 5 || !finite([u, v]))
        invalid('Invalid cube coordinate');
    const d = face === 0 ? [1, -v, -u] : face === 1 ? [-1, -v, u] : face === 2 ? [u, 1, v] : face === 3 ? [u, -1, -v] : face === 4 ? [u, -v, 1] : [-u, -v, -1];
    const l = Math.hypot(...d);
    return [d[0] / l, d[1] / l, d[2] / l];
}
export function sampleCube(c, d) {
    const [x, y, z] = d, a = Math.abs(x), b = Math.abs(y), e = Math.abs(z), m = Math.max(a, b, e);
    if (!finite(d) || m === 0)
        invalid('Invalid cube direction');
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
        u = (z > 0 ? x : -x) / e;
        v = -y / e;
    }
    const n = c.size, fx = Math.max(0, Math.min(n - 1, (u + 1) * n / 2 - .5)), fy = Math.max(0, Math.min(n - 1, (v + 1) * n / 2 - .5)), ix = Math.floor(fx), iy = Math.floor(fy), jx = Math.min(n - 1, ix + 1), jy = Math.min(n - 1, iy + 1), tx = fx - ix, ty = fy - iy;
    const at = (x, y, k) => c.rgb[((face * n + y) * n + x) * 3 + k];
    return [0, 1, 2].map(k => (at(ix, iy, k) * (1 - tx) + at(jx, iy, k) * tx) * (1 - ty) + (at(ix, jy, k) * (1 - tx) + at(jx, jy, k) * tx) * ty);
}
export function sampleSky(s, d) {
    if (!s?.enabled || s.intensity === 0 || (s.lowerHemisphereBlack && d[1] < 0))
        return [0, 0, 0];
    const c = sampleCube(s.cube, d);
    return [c[0] * s.intensity, c[1] * s.intensity, c[2] * s.intensity];
}
export function validateCapture(c) {
    if (typeof c.id !== 'string' || !c.id.trim() || c.center.length !== 3 || !finite(c.center) || !Number.isSafeInteger(c.priority) || !Number.isFinite(c.blend) || c.blend <= 0)
        invalid('Invalid capture descriptor');
    if (c.shape === 'Sphere') {
        if (!Number.isFinite(c.radius) || c.radius <= 0 || c.blend > c.radius)
            invalid('Invalid sphere influence');
    }
    else if (c.shape === 'Box') {
        if (c.rotation !== undefined && (c.rotation.length !== 3 || !finite(c.rotation)))
            invalid('Invalid box rotation');
        if (c.halfExtent.length !== 3 || !finite(c.halfExtent) || c.halfExtent.some(v => v <= 0 || v < c.blend))
            invalid('Invalid box influence');
    }
    else
        invalid('Invalid capture shape');
    return structuredClone(c);
}
/** XYZ Euler angles in radians, applied X then Y then Z. Column vectors are local axes in world coordinates. */
export function captureAxes(c) {
    return rotationAxes(c.shape === 'Box' ? (c.rotation ?? [0, 0, 0]) : [0, 0, 0]);
}
function rotationAxes(rotation) {
    const [x, y, z] = rotation, a = Math.cos(x), b = Math.sin(x), d = Math.cos(y), e = Math.sin(y), f = Math.cos(z), g = Math.sin(z);
    return [[f * d, g * d, -e], [f * e * b - g * a, g * e * b + f * a, d * b], [f * e * a + g * b, g * e * a - f * b, d * a]];
}
/** Rotate a linear HDR source in world space using inverse direction sampling. */
export function rotateCube(cube, rotation) {
    if (rotation.length !== 3 || !finite(rotation))
        invalid('Invalid environment rotation');
    const c = validateCube(cube);
    if (rotation.every(v => v === 0))
        return c;
    const axes = rotationAxes(rotation), rgb = [];
    for (let f = 0; f < 6; f++)
        for (let y = 0; y < c.size; y++)
            for (let x = 0; x < c.size; x++) {
                const d = cubeDirection(f, 2 * (x + .5) / c.size - 1, 2 * (y + .5) / c.size - 1);
                rgb.push(...sampleCube(c, [dot(axes[0], d), dot(axes[1], d), dot(axes[2], d)]));
            }
    return { size: c.size, rgb };
}
function local(c, v) { const a = captureAxes(c); return [dot(a[0], v), dot(a[1], v), dot(a[2], v)]; }
export function captureBounds(c) { const a = captureAxes(c), ext = c.shape === 'Sphere' ? [c.radius, c.radius, c.radius] : [0, 1, 2].map(i => a.reduce((v, axis, k) => v + Math.abs(axis[i]) * c.halfExtent[k], 0)); return [c.center[0] - ext[0], c.center[1] - ext[1], c.center[2] - ext[2], c.center[0] + ext[0], c.center[1] + ext[1], c.center[2] + ext[2]]; }
export function reflectionCandidates(captures, bounds, limit = 2) { return captures.filter(c => overlaps(captureBounds(c), bounds)).sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : 1)).slice(0, limit); }
export function captureInfluence(c, p) {
    const d = local(c, sub(p, c.center)), edge = c.shape === 'Sphere' ? c.radius - Math.hypot(...d) : Math.min(...c.halfExtent.map((v, i) => v - Math.abs(d[i])));
    return Math.max(0, Math.min(1, edge / c.blend));
}
export function reflectionWeights(captures, p, limit = 2, visible) {
    if (!finite(p) || p.length !== 3 || !Number.isSafeInteger(limit) || limit < 1 || limit > 4)
        invalid('Invalid reflection query');
    const candidates = captures.map(c => ({ c, w: captureInfluence(c, p) })).filter(x => x.w > 0).sort((a, b) => b.c.priority - a.c.priority || b.w - a.w || (a.c.id < b.c.id ? -1 : 1)).slice(0, limit).filter(x => !visible || visible(x.c));
    let remaining = 1;
    const result = [];
    for (let i = 0; i < candidates.length;) {
        let j = i + 1;
        while (j < candidates.length && candidates[j].c.priority === candidates[i].c.priority)
            j++;
        const group = candidates.slice(i, j), sum = group.reduce((a, b) => a + b.w, 0), used = remaining * Math.min(1, sum);
        for (const x of group)
            result.push({ id: x.c.id, weight: used * x.w / sum });
        remaining -= used;
        i = j;
    }
    return { captures: result, sky: remaining };
}
export function parallaxDirection(c, p, d) {
    if (!finite(p) || !finite(d) || p.length !== 3 || d.length !== 3 || Math.abs(Math.hypot(...d) - 1) > 1e-6)
        invalid('Invalid reflection ray');
    if (captureInfluence(c, p) <= 0)
        return [...d];
    const world = sub(p, c.center), q = local(c, world), dir = local(c, d);
    let t = Infinity;
    if (c.shape === 'Sphere') {
        const b = dot(q, dir), disc = b * b + c.radius * c.radius - dot(q, q);
        if (disc < 0)
            return [...d];
        t = -b + Math.sqrt(disc);
    }
    else
        for (let k = 0; k < 3; k++) {
            if (Math.abs(dir[k]) > 1e-12)
                t = Math.min(t, ((dir[k] > 0 ? c.halfExtent[k] : -c.halfExtent[k]) - q[k]) / dir[k]);
        }
    if (!Number.isFinite(t) || t <= 0)
        return [...d];
    const v = [world[0] + d[0] * t, world[1] + d[1] * t, world[2] + d[2] * t], len = Math.hypot(...v);
    return len > 0 ? [v[0] / len, v[1] / len, v[2] / len] : [...d];
}
export class ReflectionRegistry {
    entries = new Map();
    revision = 0;
    disposed = false;
    usable() { if (this.disposed)
        invalid('Reflection registry disposed'); }
    set(input) { this.usable(); const c = validateCapture(input); if (!this.entries.has(c.id) && this.entries.size >= 16)
        invalid('Reflection capture budget exceeded'); if (JSON.stringify(this.entries.get(c.id)) !== JSON.stringify(c)) {
        this.entries.set(c.id, c);
        this.revision++;
    } }
    remove(id) { this.usable(); if (this.entries.delete(id))
        this.revision++; }
    list() { this.usable(); return Array.from(this.entries.values(), c => structuredClone(c)); }
    select(p, limit = 2) { this.usable(); return reflectionWeights([...this.entries.values()], p, limit); }
    diagnostics() { this.usable(); return { revision: this.revision, captures: this.entries.size }; }
    reset() { this.usable(); this.entries.clear(); this.revision++; }
    dispose() { if (!this.disposed) {
        this.reset();
        this.disposed = true;
    } }
}
export function equirectangularCube(width, height, rgba, topDown, size = 64) {
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || height < 1 || width !== 2 * height || width > 4096 || rgba.length !== width * height * 4 || !Number.isSafeInteger(size) || size < 1 || size > 64)
        invalid('Invalid panorama dimensions');
    for (let i = 0; i < rgba.length; i += 4)
        for (let k = 0; k < 3; k++) {
            const v = rgba[i + k];
            if (!Number.isFinite(v) || v < 0 || v > 65504)
                invalid('Invalid panorama radiance');
        }
    const rgb = [];
    for (let f = 0; f < 6; f++)
        for (let y = 0; y < size; y++)
            for (let x = 0; x < size; x++) {
                const d = cubeDirection(f, 2 * (x + .5) / size - 1, 2 * (y + .5) / size - 1), u = Math.atan2(d[2], d[0]) / (2 * Math.PI) + .5, v = Math.asin(d[1]) / Math.PI + .5, fx = u * width - .5, fy = Math.max(0, Math.min(height - 1, (topDown ? 1 - v : v) * height - .5)), ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, jy = Math.min(height - 1, iy + 1);
                const at = (x, y, k) => rgba[(y * width + ((x % width) + width) % width) * 4 + k];
                for (let k = 0; k < 3; k++)
                    rgb.push((at(ix, iy, k) * (1 - tx) + at(ix + 1, iy, k) * tx) * (1 - ty) + (at(ix, jy, k) * (1 - tx) + at(ix + 1, jy, k) * tx) * ty);
            }
    return validateCube({ size, rgb });
}
//# sourceMappingURL=Environment.js.map