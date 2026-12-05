import { validateSky } from '../environment/Environment.js';
import { RadianceError } from '../core/RadianceError.js';
import { finite, invalid, dot, sub } from '../spatial/Math.js';
function unit(v) {
    const len = Math.hypot(...v);
    if (v.length !== 3 || !finite(v) || !Number.isFinite(len) || len === 0)
        invalid('Invalid direction');
    return Math.abs(len - 1) < 1e-12 ? [...v] : [v[0] / len, v[1] / len, v[2] / len];
}
function vector(v) { if (v.length !== 3 || !finite(v))
    invalid('Invalid vector'); return [...v]; }
function normalize(d) {
    if (typeof d.id !== 'string' || !d.id.trim() || !['Directional', 'Point', 'Spot'].includes(d.kind) || !['Static', 'Stationary', 'Movable'].includes(d.mobility))
        invalid('Invalid light identity, type or mobility');
    if (![d.enabled, d.castShadow].every(v => typeof v === 'boolean') || (d.rasterOnly !== undefined && typeof d.rasterOnly !== 'boolean'))
        invalid('Invalid light flags');
    if (![d.intensity, d.range, d.innerAngle, d.outerAngle, d.shadowExtent, d.shadowBias, d.shadowNormalBias, d.priority].every(Number.isFinite) || d.intensity < 0 || d.range < 0 || d.shadowExtent <= 0 || d.innerAngle < 0 || d.outerAngle <= 0 || d.innerAngle > d.outerAngle || d.outerAngle >= Math.PI / 2 || d.shadowNormalBias < 0)
        invalid('Invalid light parameters');
    if (d.bakeIntensity !== undefined && (!Number.isFinite(d.bakeIntensity) || d.bakeIntensity < 0))
        invalid('Invalid bake intensity');
    if (d.shadowResolution !== undefined && (!Number.isSafeInteger(d.shadowResolution) || d.shadowResolution < 128 || d.shadowResolution > 4096 || (d.shadowResolution & (d.shadowResolution - 1)) !== 0))
        invalid('Invalid requested shadow resolution');
    if (d.decay !== undefined && d.decay !== 1 && d.decay !== 2)
        invalid('Invalid attenuation exponent');
    if ((d.shadowNear !== undefined && !Number.isFinite(d.shadowNear)) || (d.shadowFar !== undefined && !Number.isFinite(d.shadowFar)))
        invalid('Invalid shadow clipping planes');
    if (d.range === 0 && (d.kind === 'Directional' || d.shadowFar === undefined))
        invalid('Unbounded local light requires explicit shadow far plane');
    const far = shadowFar(d), near = shadowNear(d, far);
    if (!Number.isFinite(near) || !Number.isFinite(far) || near <= 0 || far <= near)
        invalid('Invalid shadow clipping planes');
    const color = vector(d.color);
    if (color.some(v => v < 0))
        invalid('Invalid light color');
    return { ...d, color, position: vector(d.position), direction: unit(d.direction) };
}
function bakeLightDescriptor({ bakeIntensity, ...light }) {
    return { ...light, intensity: bakeIntensity ?? light.intensity };
}
export function transportLightDescriptor(d) {
    const { shadowResolution: _, ...transport } = bakeLightDescriptor(d);
    return { ...transport, priority: 0 };
}
/** Las propiedades mutables de un emisor se deciden por su movilidad, no por el consumidor. */
export function runtimeLightPropertyAllowed(mobility, property) {
    if (property === 'id' || property === 'kind' || property === 'mobility' || property === 'bakeIntensity')
        return false;
    return mobility === 'Movable' || mobility === 'Stationary' && (property === 'color' || property === 'intensity' || property === 'enabled');
}
export function lightPolicy(d) {
    return { direct: !d.enabled || d.intensity === 0 ? 'none' : d.mobility === 'Static' ? 'preview-dynamic' : 'dynamic', bakeDirectEligible: !d.rasterOnly && d.mobility === 'Static', bakeIndirectEligible: !d.rasterOnly && d.mobility !== 'Movable' };
}
const shadowFar = (d) => d.shadowFar ?? (d.kind === 'Directional' ? d.shadowExtent * 4 : d.range);
const shadowNear = (d, far) => d.shadowNear ?? (d.kind === 'Directional' ? .01 : Math.min(.05, far / 100));
export function lightShadowClip(d) {
    const far = shadowFar(d);
    return { near: shadowNear(d, far), far };
}
export function influenceBounds(d) {
    if (d.kind === 'Directional' || d.range === 0)
        return null;
    const [x, y, z] = d.position, r = d.range;
    return [x - r, y - r, z - r, x + r, y + r, z + r];
}
export function affectsBounds(d, b) {
    if (d.kind === 'Directional' || d.range === 0)
        return true;
    let squared = 0;
    for (let k = 0; k < 3; k++) {
        const v = d.position[k], delta = Math.max(b[k] - v, 0, v - b[k + 3]);
        squared += delta * delta;
    }
    return squared <= d.range * d.range;
}
export function planStationaryShadows(lights) {
    const candidates = lights.filter(l => l.mobility === 'Stationary' && !l.rasterOnly && l.castShadow).sort((a, b) => Number(b.kind === 'Directional') - Number(a.kind === 'Directional') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const groups = [[], [], [], []], assignments = [], fallback = [];
    // Las esferas de influencia contienen también los conos Spot; una intersección conservadora evita compartir visibilidad entre emisores incompatibles.
    const overlaps = (a, b) => a.kind === 'Directional' || b.kind === 'Directional' || a.range === 0 || b.range === 0 || Math.hypot(...sub(a.position, b.position)) <= a.range + b.range;
    for (const light of candidates) {
        const channel = groups.findIndex(group => group.every(other => !overlaps(light, other)));
        if (channel < 0) {
            fallback.push(light.id);
            continue;
        }
        groups[channel].push(light);
        assignments.push({ id: light.id, channel: channel });
    }
    return { assignments, fallback };
}
export function sampleDirect(d, point, normal) {
    const light = normalize(d), n = unit(normal);
    vector(point);
    if (lightPolicy(light).direct === 'none')
        return [0, 0, 0];
    let incoming, attenuation = 1;
    if (light.kind === 'Directional')
        incoming = [-light.direction[0], -light.direction[1], -light.direction[2]];
    else {
        const delta = sub(light.position, point), distance = Math.hypot(...delta);
        if (distance === 0 || (light.range > 0 && distance >= light.range))
            return [0, 0, 0];
        incoming = [delta[0] / distance, delta[1] / distance, delta[2] / distance];
        const cutoff = light.range > 0 ? Math.pow(Math.max(0, 1 - Math.pow(distance / light.range, 4)), 2) : 1;
        attenuation = cutoff / Math.max(light.decay === 1 ? distance : distance * distance, 0.01);
        if (light.kind === 'Spot') {
            const c = -dot(incoming, light.direction), outer = Math.cos(light.outerAngle), inner = Math.cos(light.innerAngle);
            const t = inner === outer ? (c >= outer ? 1 : 0) : Math.max(0, Math.min(1, (c - outer) / (inner - outer)));
            attenuation *= t * t * (3 - 2 * t);
        }
    }
    const factor = light.intensity * attenuation * Math.max(0, dot(n, incoming));
    return [light.color[0] * factor, light.color[1] * factor, light.color[2] * factor];
}
export class LightRegistry {
    entries = new Map();
    bakedEntries = new Map();
    revision = 0;
    bakeRevision = 0;
    disposed = false;
    enabled = true;
    sky = null;
    bakedSky = null;
    skyRevision = 0;
    hasSky() { this.usable(); return !!this.sky?.enabled && this.sky.intensity > 0; }
    getSkyRevision() { this.usable(); return this.skyRevision; }
    setSky(input, mode = 'authoring') {
        this.usable();
        const next = input ? validateSky(input) : null, old = this.sky;
        const liveChanged = JSON.stringify(next) !== JSON.stringify(old);
        if (mode === 'runtime') {
            if (!liveChanged)
                return;
            if ((!old && next?.mobility !== 'Movable') || (!next && old?.mobility !== 'Movable') || (old && next && ((old.mobility ?? 'Static') !== (next.mobility ?? 'Static') || (old.mobility ?? 'Static') === 'Static')))
                invalid('Runtime sky edit not allowed');
            if (old?.mobility === 'Stationary' && next && JSON.stringify({ ...old, intensity: next.intensity, enabled: next.enabled }) !== JSON.stringify(next))
                invalid('Stationary sky cannot change its captured source at runtime');
        }
        else {
            if (!liveChanged && (this.bakedSky === old || (old?.mobility === 'Movable' && this.bakedSky === null)))
                return;
            const nextBake = next?.mobility === 'Movable' ? null : next;
            if (JSON.stringify(this.bakedSky) !== JSON.stringify(nextBake))
                this.bakeRevision++;
            this.bakedSky = nextBake && !liveChanged ? old : nextBake;
        }
        if (liveChanged) {
            this.sky = next;
            this.skyRevision++;
            this.revision++;
        }
    }
    getBakedSky() { this.usable(); return this.bakedSky ? structuredClone(this.bakedSky) : null; }
    hasBakedSky() { this.usable(); return !!this.bakedSky?.enabled && this.bakedSky.intensity > 0; }
    getSky() { this.usable(); return this.sky ? structuredClone(this.sky) : null; }
    usable() { if (this.disposed)
        throw new RadianceError('INVALID_STATE', 'Light registry disposed'); }
    set(d, mode = 'authoring') {
        this.usable();
        const next = normalize(d), old = this.entries.get(d.id);
        const liveChanged = !old || JSON.stringify(old) !== JSON.stringify(next);
        if (mode === 'runtime') {
            if (!liveChanged)
                return;
            const source = old ?? this.bakedEntries.get(d.id);
            if (!source) {
                if (next.mobility !== 'Movable')
                    invalid('Runtime light creation requires Movable mobility');
            }
            else {
                if (source.kind !== next.kind || source.mobility !== next.mobility || source.mobility === 'Static')
                    invalid('Runtime light edit not allowed');
                const keys = new Set([...Object.keys(source), ...Object.keys(next)]);
                for (const key of keys)
                    if (JSON.stringify(source[key]) !== JSON.stringify(next[key]) && !runtimeLightPropertyAllowed(source.mobility, key))
                        invalid(`${source.mobility} light runtime edit cannot change ${key}`);
            }
        }
        else if (mode === 'authoring') {
            const previous = this.bakedEntries.get(d.id);
            if (!liveChanged && (previous === old || (!previous && next.mobility === 'Movable') || (previous && JSON.stringify(previous) === JSON.stringify(next))))
                return;
            const previousBake = previous ? transportLightDescriptor(previous) : null;
            const nextBake = next.mobility !== 'Movable' ? transportLightDescriptor(next) : null;
            if (JSON.stringify(previousBake) !== JSON.stringify(nextBake))
                this.bakeRevision++;
            if (nextBake)
                this.bakedEntries.set(d.id, !liveChanged && old ? old : next);
            else
                this.bakedEntries.delete(d.id);
        }
        if (liveChanged) {
            this.entries.set(d.id, next);
            this.revision++;
        }
    }
    get(id) { this.usable(); const d = this.entries.get(id); return d ? structuredClone(d) : undefined; }
    list() { this.usable(); return [...this.entries.values()].map(d => structuredClone(d)); }
    listBakeLights() {
        this.usable();
        const result = [];
        for (const light of this.bakedEntries.values())
            result.push(structuredClone(bakeLightDescriptor(light)));
        return result;
    }
    remove(id, mode = 'authoring') {
        this.usable();
        const old = this.entries.get(id);
        if (mode === 'runtime' && old?.mobility === 'Static')
            invalid('Runtime Static light removal not allowed');
        const live = this.entries.delete(id), baked = mode === 'authoring' && this.bakedEntries.delete(id);
        if (live)
            this.revision++;
        if (baked)
            this.bakeRevision++;
        return live || baked;
    }
    affectedPrimitives(id, scene) { const d = this.get(id); if (!this.enabled || !d || lightPolicy(d).direct === 'none')
        return []; const bounds = influenceBounds(d); return (bounds ? scene.queryBounds(bounds) : scene.listPrimitiveIds()).filter(id => { const b = scene.getPrimitiveBounds(id); return b !== undefined && affectsBounds(d, b); }).sort(); }
    setEnabled(enabled) { this.usable(); if (this.enabled !== enabled) {
        this.enabled = enabled;
        this.revision++;
    } }
    isEnabled() { this.usable(); return this.enabled; }
    isDirectVisible(id) {
        this.usable();
        const light = this.entries.get(id);
        return this.enabled && light !== undefined && lightPolicy(light).direct !== 'none';
    }
    getBakeRevision() { this.usable(); return this.bakeRevision; }
    getRevision() { this.usable(); return this.revision; }
    diagnostics() { this.usable(); return { revision: this.revision, bakeRevision: this.bakeRevision, lights: this.entries.size, enabled: this.enabled, active: this.enabled ? [...this.entries.values()].filter(d => lightPolicy(d).direct !== 'none').length : 0 }; }
    reset() { this.usable(); this.entries.clear(); this.bakedEntries.clear(); this.sky = null; this.bakedSky = null; this.skyRevision++; this.enabled = true; this.revision++; this.bakeRevision++; }
    dispose() { if (!this.disposed) {
        this.reset();
        this.disposed = true;
    } }
}
//# sourceMappingURL=LightRegistry.js.map