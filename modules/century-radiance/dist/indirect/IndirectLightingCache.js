import { RadianceError } from '../core/RadianceError.js';
import { SceneRegistry } from '../scene/SceneRegistry.js';
import { planBakeWork } from '../lightmass/Types.js';
import { staticLightingFingerprint } from '../lightmass/SceneFingerprint.js';
import { invalid, finite } from '../spatial/Math.js';
import { planVolume, volumeTransport, classifyVolume, cellCorners, cellIndex, interpolateVolume } from './Volume.js';
export class IndirectLightingCache {
    scene;
    lights;
    worker;
    blocked;
    result = null;
    job = null;
    disposed = false;
    state = 'idle';
    progress = 0;
    builds = 0;
    published = 0;
    error = null;
    totalMs = 0;
    entries = new Map();
    hits = 0;
    misses = 0;
    lookupMs = 0;
    constructor(scene, lights, worker, blocked = () => false) {
        this.scene = scene;
        this.lights = lights;
        this.worker = worker;
        this.blocked = blocked;
    }
    hasBakedSky() { this.usable(); return this.current() && this.result.settings.bounces > 0 && this.lights.hasBakedSky(); }
    get isValid() { return this.current(); }
    get receiverRevision() { return this.scene.getRevision(); }
    receiverChangesSince(revision) { return this.scene.primitiveChangesSince(revision); }
    get publicationCount() { return this.published; }
    get isBuilding() { return this.job !== null; }
    usable() { if (this.disposed)
        throw new RadianceError('INVALID_STATE', 'Indirect lighting cache disposed'); }
    current() { return this.result !== null && this.result.sceneRevision === this.scene.getStaticRevision() && this.result.lightRevision === this.lights.getBakeRevision(); }
    check(job, s, l) { if (job.signal.aborted || this.job !== job || this.disposed)
        throw new RadianceError('WORKER_CANCELLED', 'Indirect volume cancelled'); if (s !== this.scene.getStaticRevision() || l !== this.lights.getBakeRevision())
        throw new RadianceError('INVALID_STATE', 'Indirect volume stale'); }
    async execute(options, action) {
        this.usable();
        if (this.job || this.blocked())
            throw new RadianceError('INVALID_STATE', 'Lighting build already active');
        if (options.signal?.aborted)
            throw new RadianceError('WORKER_CANCELLED', 'Indirect volume cancelled');
        const job = new AbortController(), abort = () => job.abort(), start = performance.now(), s = this.scene.getStaticRevision(), l = this.lights.getBakeRevision();
        this.job = job;
        this.state = 'building';
        this.error = null;
        this.progress = 0;
        options.signal?.addEventListener('abort', abort, { once: true });
        try {
            const result = await action(job, s, l);
            this.check(job, s, l);
            const packed = { ...result, coefficients: Float32Array.from(result.coefficients), usable: Uint8Array.from(result.usable), cells: Uint8Array.from(result.cells) };
            const previousPublication = this.published;
            const publish = () => {
                this.usable();
                if (options.signal?.aborted || this.published !== previousPublication || this.scene.getStaticRevision() !== s || this.lights.getBakeRevision() !== l) {
                    throw new RadianceError('INVALID_STATE', 'Indirect volume publication is stale');
                }
                this.result = packed;
                this.entries.clear();
                this.published++;
            };
            const output = structuredClone(result);
            if (options.stage)
                options.stage(output, publish);
            else
                publish();
            this.progress = 1;
            this.state = 'complete';
            return output;
        }
        catch (e) {
            if (this.job === job) {
                this.state = job.signal.aborted ? 'cancelled' : 'failed';
                this.error = e instanceof Error ? e.message : String(e);
            }
            throw e;
        }
        finally {
            options.signal?.removeEventListener('abort', abort);
            if (this.job === job) {
                this.job = null;
                this.totalMs = performance.now() - start;
            }
        }
    }
    async build(input, volume, options = {}) {
        return this.execute(options, async (job, s, l) => {
            this.builds++;
            const config = structuredClone(volume), layout = planVolume(config), settings = volumeTransport(input, layout), fingerprint = await staticLightingFingerprint(this.scene, this.lights);
            this.check(job, s, l);
            const sky = this.lights.getBakedSky();
            const request = { ...(sky ? { sky } : {}), scene: this.scene.createStaticSnapshot(), lights: this.lights.listBakeLights(), lightRevision: l, settings, volume: config };
            const response = await this.worker(request, { signal: job.signal, idleTimeoutMs: 120_000, ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}), onProgress: f => { if (this.job === job) {
                    this.progress = Math.max(this.progress, Math.min(.99, f));
                    options.onProgress?.(this.progress);
                } } });
            this.check(job, s, l);
            if (response.bytes !== response.buffer.byteLength || response.bytes > 16 * 1024 * 1024)
                invalid('Invalid volume response size');
            const r = JSON.parse(new TextDecoder().decode(response.buffer));
            if (r.sceneRevision !== s || r.lightRevision !== l || JSON.stringify(r.settings) !== JSON.stringify(settings) || JSON.stringify(r.volume) !== JSON.stringify(config))
                invalid('Invalid volume response identity');
            this.validate(r);
            return { ...r, fingerprint };
        });
    }
    validate(r) {
        if (r.schema !== 'century-indirect-volume/v1')
            invalid('Invalid volume schema');
        const l = planVolume(r.volume), settings = volumeTransport(r.settings, l);
        if (JSON.stringify(l) !== JSON.stringify(r.layout) || JSON.stringify(settings) !== JSON.stringify(r.settings) || !Array.isArray(r.coefficients) || !Array.isArray(r.usable) || !Array.isArray(r.cells) || r.coefficients.length !== l.probes * 12 || r.usable.length !== l.probes || r.cells.length !== l.cells)
            invalid('Invalid volume layout');
        if (!finite(r.coefficients) || r.coefficients.some(v => Math.fround(v) !== v) || r.usable.some(v => v !== 0 && v !== 1) || r.cells.some(v => v !== 0 && v !== 1))
            invalid('Invalid volume data');
        const used = Array(l.probes).fill(0);
        for (let z = 0; z < l.dimensions[2] - 1; z++)
            for (let y = 0; y < l.dimensions[1] - 1; y++)
                for (let x = 0; x < l.dimensions[0] - 1; x++)
                    if (r.cells[cellIndex(l, x, y, z)])
                        for (const k of cellCorners(l, x, y, z))
                            used[k] = 1;
        for (let i = 0; i < l.probes; i++) {
            if (used[i] !== r.usable[i])
                invalid('Invalid volume visibility mask');
            for (let j = 0; j < 3; j++) {
                const base = r.coefficients[i * 12 + j];
                if (base < 0 || (!used[i] && base !== 0))
                    invalid('Invalid SH energy');
                for (let k = 1; k < 4; k++)
                    if (Math.abs(r.coefficients[i * 12 + k * 3 + j]) > Math.sqrt(3) * base + Math.max(1e-6, base * 1e-6))
                        invalid('Invalid SH directional energy');
            }
        }
        planBakeWork(settings, l.probes, used.reduce((a, b) => a + b, 0));
        const st = r.stats;
        if (!Object.values(st).every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0) || st.rays > settings.maxRays || st.hits > st.rays || st.occluded > st.hits || st.lightTests > settings.maxLightTests || st.trajectories !== used.reduce((a, b) => a + b, 0) * settings.rays * Number(settings.bounces > 0))
            invalid('Invalid volume work counters');
    }
    async importResult(text, options = {}) { return this.execute(options, async (job, s, l) => { if (text.length > 16 * 1024 * 1024)
        invalid('Volume import too large'); const r = JSON.parse(text); this.validate(r); if (options.expectedBounds && r.volume.bounds.some((v, i) => Math.abs(v - options.expectedBounds[i]) > 1e-6))
        invalid('Volume importance bounds mismatch'); const fingerprint = await staticLightingFingerprint(this.scene, this.lights); this.check(job, s, l); if (r.fingerprint !== fingerprint)
        invalid('Volume scene mismatch'); const snapshot = SceneRegistry.fromStaticSnapshot(this.scene.createStaticSnapshot()); try {
        const masks = await classifyVolume(snapshot, r.layout, async () => { this.check(job, s, l); await new Promise(resolve => setTimeout(resolve, 0)); });
        if (JSON.stringify(masks.cells) !== JSON.stringify(r.cells) || JSON.stringify(masks.usable) !== JSON.stringify(r.usable))
            invalid('Volume visibility mismatch');
    }
    finally {
        snapshot.dispose();
    } return { ...r, sceneRevision: s, lightRevision: l }; }); }
    isReceiver(id) { this.usable(); const p = this.scene.getPrimitive(id); return this.current() && p?.mobility === 'Movable' && p.receiveIndirect !== false; }
    sample(id) {
        this.usable();
        if (!this.current()) {
            this.entries.clear();
            return null;
        }
        const p = this.scene.getPrimitive(id), b = this.scene.getPrimitiveBounds(id);
        if (!p || p.mobility !== 'Movable' || p.receiveIndirect === false || !b) {
            this.entries.delete(id);
            return null;
        }
        const point = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2];
        const cached = this.entries.get(id);
        if (cached && cached.point.every((v, i) => v === point[i])) {
            this.hits++;
            return cached.value ? [...cached.value] : null;
        }
        const start = performance.now(), value = interpolateVolume(this.result, point);
        this.lookupMs += performance.now() - start;
        this.misses++;
        if (this.entries.size < 100000 || this.entries.has(id))
            this.entries.set(id, { point, value });
        return value ? [...value] : null;
    }
    release(id) { this.entries.delete(id); }
    getResult() { this.usable(); const r = this.result; return r ? structuredClone({ ...r, coefficients: Array.from(r.coefficients), usable: Array.from(r.usable), cells: Array.from(r.cells) }) : null; }
    diagnostics() { this.usable(); if (!this.current())
        this.entries.clear(); const r = this.result; for (const id of this.entries.keys())
        if (!this.scene.getPrimitive(id))
            this.entries.delete(id); return { state: this.state, progress: this.progress, builds: this.builds, published: this.published, valid: this.current(), probes: r?.layout.probes ?? 0, usableProbes: r?.usable.reduce((a, b) => a + b, 0) ?? 0, safeCells: r?.cells.reduce((a, b) => a + b, 0) ?? 0, packedBytes: r ? 49 * r.layout.probes + r.layout.cells : 0, cacheEntries: this.entries.size, hits: this.hits, misses: this.misses, lookupMs: this.lookupMs, totalMs: this.totalMs, stats: r ? { ...r.stats } : null, lastError: this.error }; }
    cancel() { this.usable(); this.job?.abort(); }
    reset() { this.usable(); this.job?.abort(); this.job = null; this.result = null; this.entries.clear(); this.state = 'idle'; this.progress = this.totalMs = this.hits = this.misses = this.lookupMs = 0; this.error = null; }
    dispose() { if (!this.disposed) {
        this.reset();
        this.disposed = true;
    } }
}
//# sourceMappingURL=IndirectLightingCache.js.map