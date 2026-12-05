import { RadianceError } from '../core/RadianceError.js';
import { Bvh } from '../spatial/Bvh.js';
import { copyGeometry, copyGeometryAttributes, opticalGeometryBytes, triangleBarycentric, geometryTree, packGeometry, unpackGeometry, encodeTree, decodeTree, vertex } from '../spatial/Geometry.js';
import { finite, invalid, inverse, transform, transformBounds, overlaps, rayTriangle, rayBox, validBounds, sub, cross } from '../spatial/Math.js';
import { copyOpticalMaterial as materialCopy, equalOpticalMaterial, opticalMaterialBytes, sampleOpticalMaterial } from './OpticalMaterial.js';
import { bakeWorkLimits } from '../lightmass/WorkPolicy.js';
const checkId = (id) => {
    if (typeof id !== 'string' || !id.trim())
        invalid('Empty scene identity');
};
const boundsCopy = (b) => [...b];
const materialIdsFor = (d) => new Set([d.materialId, ...(d.materialRanges ?? []).map(r => r.materialId)]);
const copyPrimitive = (d) => ({ ...d, transform: [...d.transform], ...(d.materialRanges ? { materialRanges: d.materialRanges.map(r => ({ ...r })) } : {}), ...(d.deformedBounds ? { deformedBounds: boundsCopy(d.deformedBounds) } : {}) });
const sameRanges = (a, b) => (a.materialRanges?.length ?? 0) === (b.materialRanges?.length ?? 0) && (a.materialRanges ?? []).every((r, i) => { const q = b.materialRanges[i]; return r.start === q.start && r.count === q.count && r.materialId === q.materialId; });
const samePoseBounds = (a, b) => a.deformedBounds === undefined && b.deformedBounds === undefined || !!a.deformedBounds && !!b.deformedBounds && a.deformedBounds.every((v, i) => v === b.deformedBounds[i]);
const materialAt = (d, t) => {
    const ranges = d.materialRanges;
    if (!ranges)
        return d.materialId;
    let lo = 0, hi = ranges.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >>> 1, r = ranges[mid];
        if (t < r.start)
            hi = mid - 1;
        else if (t >= r.start + r.count)
            lo = mid + 1;
        else
            return r.materialId;
    }
    return invalid('Triangle has no optical material');
};
export class SceneRegistry {
    workerBuild;
    regionSize;
    maxRegions;
    geometries = new Map();
    materials = new Map();
    primitives = new Map();
    materialUsers = new Map();
    pending = new Map();
    regions = new Map();
    slots = new Map();
    ids = [];
    tlas = Bvh.build([]);
    dirty = false;
    disposed = false;
    revision = 0;
    primitiveHistory = [];
    spatialRevision = 0;
    spatialHistory = [];
    staticRevision = 0;
    blasBuilds = 0;
    tlasBuilds = 0;
    refits = 0;
    refitNodes = 0;
    rays = 0;
    volumeQueries = 0;
    buildMs = 0;
    blasBuildMs = 0;
    tlasBuildMs = 0;
    workerBuilds = 0;
    refitMs = 0;
    queryMs = 0;
    discardedBuilds = 0;
    constructor(workerBuild, regionSize = 4, maxRegions = 64) {
        this.workerBuild = workerBuild;
        this.regionSize = regionSize;
        this.maxRegions = maxRegions;
        if (!Number.isFinite(regionSize) || regionSize <= 0 || !Number.isSafeInteger(maxRegions) || maxRegions < 1)
            invalid('Invalid region limits');
    }
    usable() {
        if (this.disposed)
            throw new RadianceError('INVALID_STATE', 'Scene registry disposed');
    }
    changed(staticChange, affected = [], ids = [], transformsOnly = false) {
        this.revision++;
        const changedIds = ids === null ? null : Array.from(ids);
        this.primitiveHistory.push({ revision: this.revision, ids: changedIds && changedIds.length <= 256 ? changedIds : null, transformsOnly });
        if (this.primitiveHistory.length > 128)
            this.primitiveHistory.shift();
        if (staticChange)
            this.staticRevision++;
        if (affected.length)
            this.recordSpatialChange(affected);
        if (affected.length)
            for (const [key, region] of this.regions)
                if (affected.some(b => overlaps(b, region.bounds)))
                    this.regions.delete(key);
    }
    recordSpatialChange(bounds) {
        this.spatialRevision++;
        this.spatialHistory.push({ revision: this.spatialRevision, bounds: bounds && bounds.length <= 256 ? bounds.map(boundsCopy) : null });
        if (this.spatialHistory.length > 128)
            this.spatialHistory.shift();
    }
    getRefitMs() { this.usable(); return this.refitMs; }
    getRevision() { this.usable(); return this.revision; }
    primitiveChangesSince(revision) {
        this.usable();
        if (!Number.isSafeInteger(revision) || revision < 0 || revision > this.revision)
            invalid('Invalid primitive revision');
        if (revision === this.revision)
            return { revision, ids: [], transformsOnly: true };
        if (revision < (this.primitiveHistory[0]?.revision ?? this.revision + 1) - 1)
            return { revision: this.revision, ids: null, transformsOnly: false };
        const ids = new Set();
        let transformsOnly = true;
        for (const change of this.primitiveHistory) {
            if (change.revision <= revision)
                continue;
            if (!change.ids)
                return { revision: this.revision, ids: null, transformsOnly: false };
            for (const id of change.ids)
                ids.add(id);
            if (ids.size > 512)
                return { revision: this.revision, ids: null, transformsOnly: false };
            transformsOnly &&= change.transformsOnly;
        }
        return { revision: this.revision, ids: [...ids], transformsOnly };
    }
    getSpatialRevision() { this.usable(); return this.spatialRevision; }
    spatialChangesSince(revision) {
        this.usable();
        if (!Number.isSafeInteger(revision) || revision < 0 || revision > this.spatialRevision)
            invalid('Invalid spatial revision');
        if (revision === this.spatialRevision)
            return { revision, bounds: [] };
        if (revision < (this.spatialHistory[0]?.revision ?? this.spatialRevision + 1) - 1)
            return { revision: this.spatialRevision, bounds: null };
        const bounds = [];
        for (const item of this.spatialHistory) {
            if (item.revision <= revision)
                continue;
            if (!item.bounds || bounds.length + item.bounds.length > 512)
                return { revision: this.spatialRevision, bounds: null };
            bounds.push(...item.bounds.map(boundsCopy));
        }
        return { revision: this.spatialRevision, bounds };
    }
    getPrimitiveBounds(id) { this.usable(); const p = this.primitives.get(id); return p ? boundsCopy(p.bounds) : undefined; }
    staticUser(ids) {
        for (const id of ids)
            if (this.primitives.has(id) && this.primitives.get(id).descriptor.mobility !== 'Movable')
                return true;
        return false;
    }
    geometry(id) {
        const g = this.geometries.get(id);
        if (!g)
            invalid(`Unknown geometry: ${id}`);
        return g;
    }
    primitive(id) {
        const p = this.primitives.get(id);
        if (!p)
            invalid(`Unknown primitive: ${id}`);
        return p;
    }
    cancel(id) {
        this.pending.get(id)?.abort();
        this.pending.delete(id);
    }
    setGeometry(id, input) {
        this.usable();
        checkId(id);
        const begin = performance.now(), data = copyGeometry(input), tree = geometryTree(data);
        this.cancel(id);
        this.publish(id, data, tree, performance.now() - begin);
    }
    async setGeometryAsync(id, input, options = {}) {
        this.usable();
        checkId(id);
        if (options.signal?.aborted)
            throw new RadianceError('WORKER_CANCELLED', 'Geometry build cancelled');
        if (!this.workerBuild)
            throw new RadianceError('WORKER_UNAVAILABLE', 'Scene worker unavailable');
        const begin = performance.now(), data = copyGeometry(input);
        this.cancel(id);
        const controller = new AbortController();
        this.pending.set(id, controller);
        const abort = () => controller.abort();
        if (options.signal?.aborted)
            abort();
        else
            options.signal?.addEventListener('abort', abort, { once: true });
        try {
            const result = await this.workerBuild(packGeometry(data), { ...options, signal: controller.signal });
            if (controller.signal.aborted || this.pending.get(id) !== controller || this.disposed)
                throw new RadianceError('WORKER_CANCELLED', 'Geometry publication cancelled');
            const tree = decodeTree(result.buffer, data.indices.length / 3);
            this.publish(id, data, tree, performance.now() - begin);
            this.workerBuilds++;
        }
        catch (error) {
            this.discardedBuilds++;
            throw error;
        }
        finally {
            options.signal?.removeEventListener('abort', abort);
            if (this.pending.get(id) === controller)
                this.pending.delete(id);
        }
    }
    updateGeometryOpticalAttributes(id, input) {
        this.usable();
        const g = this.geometry(id), attrs = copyGeometryAttributes(input, g.data.positions.length / 3);
        this.cancel(id);
        g.data = { positions: g.data.positions, indices: g.data.indices, ...attrs };
        this.changed(this.staticUser(g.refs), [], g.refs);
    }
    publish(id, data, tree, ms) {
        const refs = this.geometries.get(id)?.refs ?? new Set();
        const bounds = new Map();
        for (const ref of refs) {
            const p = this.primitive(ref);
            bounds.set(ref, transformBounds(p.descriptor.transform, p.descriptor.deformedBounds ?? tree.nodes[0].bounds));
        }
        const affected = [...refs].map(ref => this.primitive(ref).bounds);
        this.geometries.set(id, { data, tree, refs });
        this.blasBuilds++;
        this.buildMs += ms;
        this.blasBuildMs += ms;
        for (const [ref, b] of bounds) {
            this.primitive(ref).bounds = b;
            this.refit(ref);
        }
        this.changed(this.staticUser(refs), [...affected, ...bounds.values()], refs);
    }
    getStaticRevision() { this.usable(); return this.staticRevision; }
    createStaticSnapshot(maxBytes = bakeWorkLimits.snapshotBytes, maxTriangles = 1_000_000) {
        this.usable();
        if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > bakeWorkLimits.snapshotBytes)
            invalid('Invalid bake snapshot byte budget');
        const primitives = [], geometries = [], materials = [];
        const geometryIds = new Set(), materialIds = new Set();
        let bytes = 0, triangles = 0;
        for (const p of this.primitives.values()) {
            const d = p.descriptor;
            if (d.mobility === 'Movable')
                continue;
            const g = this.geometry(d.geometryId);
            triangles += g.data.indices.length / 3;
            if (triangles > maxTriangles || primitives.length >= 100_000)
                invalid('Bake snapshot primitive/triangle budget exceeded');
            if (!geometryIds.has(d.geometryId)) {
                bytes += opticalGeometryBytes(g.data) + 8 + g.data.positions.byteLength + g.data.indices.byteLength + 8 * (2 + g.tree.nodes.length * 11 + g.data.indices.length / 3);
                if (bytes > maxBytes)
                    invalid('Bake snapshot geometry byte budget exceeded');
                geometries.push({ id: d.geometryId, geometry: packGeometry(g.data), tree: encodeTree(g.tree), ...copyGeometryAttributes(g.data, g.data.positions.length / 3) });
                geometryIds.add(d.geometryId);
            }
            for (const id of materialIdsFor(d))
                if (!materialIds.has(id)) {
                    const material = this.materials.get(id);
                    bytes += opticalMaterialBytes(material);
                    if (bytes > maxBytes)
                        invalid('Bake snapshot optical byte budget exceeded');
                    materials.push({ id, descriptor: materialCopy(material) });
                    materialIds.add(id);
                }
            bytes += new TextEncoder().encode(JSON.stringify(d.materialRanges ?? [])).byteLength;
            if (bytes > maxBytes)
                invalid('Bake snapshot material range budget exceeded');
            primitives.push(copyPrimitive(d));
        }
        return { revision: this.staticRevision, geometries, materials, primitives };
    }
    static fromStaticSnapshot(snapshot) {
        const bytes = snapshot.geometries.reduce((n, g) => n + g.geometry.byteLength + g.tree.byteLength + opticalGeometryBytes(g), 0) + snapshot.materials.reduce((n, m) => n + opticalMaterialBytes(m.descriptor), 0) + snapshot.primitives.reduce((n, p) => n + new TextEncoder().encode(JSON.stringify(p.materialRanges ?? [])).byteLength, 0);
        if (bytes > bakeWorkLimits.snapshotBytes)
            invalid('Bake snapshot optical byte budget exceeded');
        const scene = new SceneRegistry();
        for (const g of snapshot.geometries) {
            const data = unpackGeometry(g.geometry), tree = decodeTree(g.tree, data.indices.length / 3);
            scene.publish(g.id, { ...data, ...copyGeometryAttributes(g, data.positions.length / 3) }, tree, 0);
        }
        for (const m of snapshot.materials)
            scene.setMaterial(m.id, m.descriptor);
        for (const p of snapshot.primitives) {
            if (p.mobility === 'Movable')
                invalid('Movable primitive in static snapshot');
            scene.setPrimitive(p);
        }
        return scene;
    }
    getTriangleCount(id) { this.usable(); return this.geometry(this.primitive(id).descriptor.geometryId).data.indices.length / 3; }
    getWorldTriangle(id, triangle) {
        this.usable();
        const p = this.primitive(id), g = this.geometry(p.descriptor.geometryId).data;
        if (p.descriptor.deformedBounds)
            invalid('Deformed receiver has no authoritative ray geometry');
        if (!Number.isSafeInteger(triangle) || triangle < 0 || triangle >= g.indices.length / 3)
            invalid('Invalid triangle identity');
        const m = p.descriptor.transform, v0 = vertex(g, triangle, 0), v1 = vertex(g, triangle, 1), v2 = vertex(g, triangle, 2);
        const a = transform(m, v0), b = transform(m, v1), c = transform(m, v2);
        const local = cross(sub(v1, v0), sub(v2, v0)), inv = p.inverse;
        const normal = [inv[0] * local[0] + inv[1] * local[1] + inv[2] * local[2], inv[4] * local[0] + inv[5] * local[1] + inv[6] * local[2], inv[8] * local[0] + inv[9] * local[1] + inv[10] * local[2]];
        const length = Math.hypot(...normal), area = Math.hypot(...cross(sub(b, a), sub(c, a))) / 2;
        return { a, b, c, normal: length > 0 ? [normal[0] / length, normal[1] / length, normal[2] / length] : [0, 0, 0], area };
    }
    getGeometry(id) {
        this.usable();
        const g = this.geometries.get(id);
        return g ? { positions: g.data.positions.slice(), indices: g.data.indices.slice(), ...copyGeometryAttributes(g.data, g.data.positions.length / 3) } : undefined;
    }
    getPrimitive(id) {
        this.usable();
        const p = this.primitives.get(id);
        return p ? copyPrimitive(p.descriptor) : undefined;
    }
    listPrimitiveIds() {
        this.usable();
        return [...this.primitives.keys()];
    }
    removeGeometry(id) {
        this.usable();
        const g = this.geometries.get(id);
        if (g?.refs.size)
            invalid('Geometry still referenced');
        this.cancel(id);
        const removed = this.geometries.delete(id);
        if (removed)
            this.changed(false);
        return removed;
    }
    setMaterial(id, descriptor) {
        this.usable();
        checkId(id);
        const value = materialCopy(descriptor), old = this.materials.get(id);
        if (old && equalOpticalMaterial(old, value))
            return;
        this.materials.set(id, value);
        this.changed(this.staticUser(this.materialUsers.get(id) ?? []), [], this.materialUsers.get(id) ?? []);
    }
    sampleMaterial(id, triangle, barycentric) {
        this.usable();
        const p = this.primitive(id), g = this.geometry(p.descriptor.geometryId).data, m = this.materials.get(materialAt(p.descriptor, triangle));
        if (!Number.isSafeInteger(triangle) || triangle < 0 || triangle >= g.indices.length / 3 || barycentric.length !== 3 || barycentric.some(v => !Number.isFinite(v) || v < 0) || Math.abs(barycentric.reduce((a, b) => a + b, 0) - 1) > 1e-6)
            invalid('Invalid optical sample');
        return this.worldOpticalSample(p, sampleOpticalMaterial(m, g, triangle, barycentric));
    }
    sampleMaterialAtPoint(id, triangle, point) {
        this.usable();
        const p = this.primitive(id), g = this.geometry(p.descriptor.geometryId).data, m = this.materials.get(materialAt(p.descriptor, triangle));
        if (!m.maps && !m.vertexColors)
            return { color: [...m.color], emissive: [...(m.emissive ?? [0, 0, 0])], roughness: m.roughness, metalness: m.metalness, opacity: m.opacity ?? 1 };
        return this.worldOpticalSample(p, sampleOpticalMaterial(m, g, triangle, triangleBarycentric(g, triangle, transform(p.inverse, point))));
    }
    worldOpticalSample(p, sample) {
        if (!sample.normal)
            return sample;
        const n = sample.normal, i = p.inverse, v = [i[0] * n[0] + i[1] * n[1] + i[2] * n[2], i[4] * n[0] + i[5] * n[1] + i[6] * n[2], i[8] * n[0] + i[9] * n[1] + i[10] * n[2]], length = Math.hypot(...v);
        return length > 0 ? { ...sample, normal: [v[0] / length, v[1] / length, v[2] / length] } : sample;
    }
    getMaterial(id) {
        this.usable();
        const value = this.materials.get(id);
        return value ? materialCopy(value) : undefined;
    }
    removeMaterial(id) {
        this.usable();
        if (this.materialUsers.get(id)?.size)
            invalid('Material still referenced');
        const removed = this.materials.delete(id);
        if (removed)
            this.changed(false);
        return removed;
    }
    setPrimitive(d) {
        this.usable();
        checkId(d.id);
        const g = this.geometry(d.geometryId);
        if ([...materialIdsFor(d)].some(id => !this.materials.has(id)))
            invalid('Unknown material');
        if (d.materialRanges) {
            let end = 0;
            if (!d.materialRanges.length)
                invalid('Empty material ranges');
            for (const r of d.materialRanges) {
                if (!Number.isSafeInteger(r.start) || !Number.isSafeInteger(r.count) || r.start !== end || r.count < 1)
                    invalid('Invalid material range');
                end += r.count;
            }
            if (end !== g.data.indices.length / 3)
                invalid('Incomplete material ranges');
        }
        if (!['Static', 'Stationary', 'Movable'].includes(d.mobility))
            invalid('Invalid mobility');
        if (d.receiveIndirect !== undefined && typeof d.receiveIndirect !== 'boolean')
            invalid('Invalid indirect reception policy');
        if ([d.castShadow, d.receiveShadow].some(v => v !== undefined && typeof v !== 'boolean'))
            invalid('Invalid primitive shadow policy');
        if (d.deformedBounds) {
            if (d.mobility !== 'Movable')
                invalid('Deformed bounds require Movable receiver');
            validBounds(d.deformedBounds);
        }
        const matrix = [...d.transform], old = this.primitives.get(d.id);
        const unchangedTransform = old !== undefined && matrix.length === 16 && matrix.every((v, i) => v === old.descriptor.transform[i]);
        const spatialChange = !old || !unchangedTransform || old.descriptor.geometryId !== d.geometryId || !samePoseBounds(old.descriptor, d);
        const shadowChange = !!old && (old.descriptor.castShadow !== d.castShadow || old.descriptor.receiveShadow !== d.receiveShadow);
        const inv = unchangedTransform ? old.inverse : inverse(matrix), bounds = spatialChange ? transformBounds(matrix, d.deformedBounds ?? g.tree.nodes[0].bounds) : old.bounds;
        if (old && old.descriptor.geometryId === d.geometryId && old.descriptor.materialId === d.materialId && sameRanges(old.descriptor, d) && samePoseBounds(old.descriptor, d) && old.descriptor.mobility === d.mobility && old.descriptor.receiveIndirect === d.receiveIndirect && !shadowChange && matrix.every((v, i) => v === old.descriptor.transform[i]))
            return;
        if (old)
            this.unlink(old.descriptor);
        const descriptor = copyPrimitive({ ...d, transform: matrix });
        this.primitives.set(d.id, { descriptor, inverse: inv, bounds });
        g.refs.add(d.id);
        for (const id of materialIdsFor(d)) {
            let users = this.materialUsers.get(id);
            if (!users) {
                users = new Set();
                this.materialUsers.set(id, users);
            }
            users.add(d.id);
        }
        if (!old)
            this.dirty = true;
        else if (spatialChange)
            this.refit(d.id);
        this.changed(d.mobility !== 'Movable' || (old !== undefined && old.descriptor.mobility !== 'Movable'), spatialChange || shadowChange ? (old ? [old.bounds, bounds] : [bounds]) : [], [d.id], !!old && d.mobility === 'Movable' && old.descriptor.mobility === d.mobility && old.descriptor.geometryId === d.geometryId && old.descriptor.materialId === d.materialId && sameRanges(old.descriptor, d) && old.descriptor.receiveIndirect === d.receiveIndirect && !shadowChange && spatialChange);
    }
    updateTransform(id, matrix) {
        this.usable();
        this.setPrimitive({ ...this.primitive(id).descriptor, transform: matrix });
    }
    updateReceiverPose(id, matrix, bounds) {
        this.usable();
        const p = this.primitive(id);
        if (!p.descriptor.deformedBounds)
            invalid('Not a deformed receiver');
        this.setPrimitive({ ...p.descriptor, transform: matrix, deformedBounds: bounds });
    }
    unlink(d) {
        this.geometry(d.geometryId).refs.delete(d.id);
        for (const id of materialIdsFor(d)) {
            const users = this.materialUsers.get(id);
            users?.delete(d.id);
            if (!users?.size)
                this.materialUsers.delete(id);
        }
    }
    removePrimitive(id) {
        this.usable();
        const p = this.primitives.get(id);
        if (!p)
            return false;
        this.unlink(p.descriptor);
        this.primitives.delete(id);
        this.dirty = true;
        this.changed(p.descriptor.mobility !== 'Movable', [p.bounds], [id]);
        return true;
    }
    ensureTree() {
        if (!this.dirty)
            return;
        const begin = performance.now();
        this.ids = [...this.primitives.keys()];
        this.slots.clear();
        this.ids.forEach((id, i) => this.slots.set(id, i));
        this.tlas = Bvh.build(this.ids.map(id => this.primitive(id).bounds), 1);
        this.dirty = false;
        this.tlasBuilds++;
        const elapsed = performance.now() - begin;
        this.buildMs += elapsed;
        this.tlasBuildMs += elapsed;
    }
    refit(id) {
        if (this.dirty)
            return;
        const slot = this.slots.get(id);
        if (slot === undefined)
            return;
        const begin = performance.now();
        this.refitNodes += this.tlas.refit(slot, i => this.primitive(this.ids[i]).bounds);
        this.refits++;
        this.refitMs += performance.now() - begin;
    }
    queryBounds(bounds) {
        this.usable();
        validBounds(bounds);
        this.ensureTree();
        const begin = performance.now(), out = [];
        this.tlas.query(bounds, i => {
            const id = this.ids[i];
            if (overlaps(this.primitive(id).bounds, bounds))
                out.push(id);
        });
        this.volumeQueries++;
        this.queryMs += performance.now() - begin;
        return out.sort();
    }
    raycast(origin, direction, maxDistance = Infinity, shadowOnly = false) {
        this.usable();
        if (origin.length !== 3 || direction.length !== 3 || !finite(origin) || !finite(direction) || !(maxDistance >= 0))
            invalid('Invalid ray');
        const length = Math.hypot(...direction);
        if (!length || !Number.isFinite(length))
            invalid('Invalid direction');
        const d = [direction[0] / length, direction[1] / length, direction[2] / length];
        this.ensureTree();
        const begin = performance.now();
        let best = maxDistance, hit = null;
        this.tlas.ray(origin, d, () => best, i => {
            const id = this.ids[i], p = this.primitive(id), g = this.geometry(p.descriptor.geometryId);
            if (p.descriptor.deformedBounds || (shadowOnly && p.descriptor.castShadow === false) || rayBox(p.bounds, origin, d, best) === Infinity)
                return;
            const o = transform(p.inverse, origin), local = transform(p.inverse, d, 0);
            g.tree.ray(o, local, () => best, t => {
                const distance = rayTriangle(o, local, vertex(g.data, t, 0), vertex(g.data, t, 1), vertex(g.data, t, 2), best);
                if (distance === Infinity)
                    return;
                if (distance === best && hit && (id > hit.primitiveId || (id === hit.primitiveId && t >= hit.triangle)))
                    return;
                const materialId = materialAt(p.descriptor, t), material = this.materials.get(materialId);
                if (material.alphaTest) {
                    const point = [o[0] + local[0] * distance, o[1] + local[1] * distance, o[2] + local[2] * distance];
                    if (sampleOpticalMaterial(material, g.data, t, triangleBarycentric(g.data, t, point)).opacity < material.alphaTest)
                        return;
                }
                best = distance;
                hit = { primitiveId: id, geometryId: p.descriptor.geometryId, materialId, triangle: t, distance, point: [origin[0] + d[0] * distance, origin[1] + d[1] * distance, origin[2] + d[2] * distance] };
            });
        });
        this.rays++;
        this.queryMs += performance.now() - begin;
        return hit;
    }
    queryRegion(point, subdivide = false) {
        this.usable();
        if (point.length !== 3 || !finite(point))
            invalid('Invalid region point');
        const s = this.regionSize, x = Math.floor(point[0] / s), y = Math.floor(point[1] / s), z = Math.floor(point[2] / s);
        if (![x, y, z].every(Number.isSafeInteger))
            invalid('Region index overflow');
        const key = `${x},${y},${z}`, cached = this.regions.get(key);
        if (cached && (!subdivide || cached.microchunks.length || !cached.primitives.length)) {
            this.regions.delete(key);
            this.regions.set(key, cached);
            return structuredClone(cached);
        }
        const bounds = [x * s, y * s, z * s, (x + 1) * s, (y + 1) * s, (z + 1) * s], primitives = this.queryBounds(bounds), microchunks = [];
        if (subdivide && primitives.length) {
            const h = s / 2;
            for (let k = 0; k < 8; k++) {
                const a = bounds[0] + (k & 1 ? h : 0), b = bounds[1] + (k & 2 ? h : 0), c = bounds[2] + (k & 4 ? h : 0), bb = [a, b, c, a + h, b + h, c + h], ids = this.queryBounds(bb);
                if (ids.length)
                    microchunks.push({ key: `${key}/${k}`, bounds: bb, primitives: ids, microchunks: [] });
            }
        }
        const region = { key, bounds, primitives, microchunks };
        this.regions.delete(key);
        this.regions.set(key, region);
        while (this.regions.size > this.maxRegions)
            this.regions.delete(this.regions.keys().next().value);
        return structuredClone(region);
    }
    debug(maxNodes = 1000) {
        this.usable();
        if (!Number.isSafeInteger(maxNodes) || maxNodes < 0)
            invalid('Invalid debug limit');
        this.ensureTree();
        const blas = [];
        for (const p of this.primitives.values()) {
            for (const n of this.geometry(p.descriptor.geometryId).tree.nodes) {
                if (blas.length >= maxNodes)
                    break;
                blas.push(transformBounds(p.descriptor.transform, n.bounds));
            }
            if (blas.length >= maxNodes)
                break;
        }
        return { primitives: [...this.primitives.values()].slice(0, maxNodes).map(p => ({ id: p.descriptor.id, mobility: p.descriptor.mobility, bounds: boundsCopy(p.bounds) })), blas, tlas: this.tlas.nodes.slice(0, maxNodes).map(n => boundsCopy(n.bounds)), regions: structuredClone([...this.regions.values()]) };
    }
    diagnostics() {
        this.usable();
        this.ensureTree();
        let uniqueTriangles = 0, blasNodes = 0, instanceTriangles = 0;
        for (const g of this.geometries.values()) {
            uniqueTriangles += g.data.indices.length / 3;
            blasNodes += g.tree.nodes.length;
            instanceTriangles += g.data.indices.length / 3 * g.refs.size;
        }
        return { revision: this.revision, spatialRevision: this.spatialRevision, staticRevision: this.staticRevision, geometries: this.geometries.size, materials: this.materials.size, primitives: this.primitives.size, uniqueTriangles, instanceTriangles, blasNodes, tlasNodes: this.tlas.nodes.length, blasBuilds: this.blasBuilds, tlasBuilds: this.tlasBuilds, refits: this.refits, refitNodes: this.refitNodes, regions: this.regions.size, microchunks: [...this.regions.values()].reduce((n, r) => n + r.microchunks.length, 0), rays: this.rays, volumeQueries: this.volumeQueries, buildMs: this.buildMs, blasBuildMs: this.blasBuildMs, tlasBuildMs: this.tlasBuildMs, workerBuilds: this.workerBuilds, refitMs: this.refitMs, queryMs: this.queryMs, pendingBuilds: this.pending.size, discardedBuilds: this.discardedBuilds };
    }
    reset() {
        this.usable();
        for (const id of this.pending.keys())
            this.cancel(id);
        this.geometries.clear();
        this.materials.clear();
        this.primitives.clear();
        this.materialUsers.clear();
        this.ids = [];
        this.slots.clear();
        this.tlas = Bvh.build([]);
        this.dirty = false;
        this.regions.clear();
        this.recordSpatialChange(null);
        this.changed(true, [], null);
    }
    dispose() {
        if (!this.disposed) {
            this.reset();
            this.disposed = true;
        }
    }
}
//# sourceMappingURL=SceneRegistry.js.map