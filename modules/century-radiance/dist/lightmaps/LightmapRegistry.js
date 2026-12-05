import { planStationaryShadows } from '../lighting/LightRegistry.js';
import { planBakeWork } from '../lightmass/Types.js';
import { RadianceError } from '../core/RadianceError.js';
import { invalid } from '../spatial/Math.js';
import { planAtlas, assembleAtlas, defaultLightmapSettings } from './Atlas.js';
import { staticLightingFingerprint as lightmapFingerprint } from '../lightmass/SceneFingerprint.js';
export { staticLightingFingerprint as lightmapFingerprint } from '../lightmass/SceneFingerprint.js';
export class LightmapRegistry {
    scene;
    lights;
    lightmass;
    blocked;
    result = null;
    job = null;
    disposed = false;
    published = 0;
    builds = 0;
    status = 'idle';
    error = null;
    totalMs = 0;
    planMs = 0;
    fingerprintMs = 0;
    transportWallMs = 0;
    assemblyMs = 0;
    progress = 0;
    constructor(scene, lights, lightmass, blocked = () => false) {
        this.scene = scene;
        this.lights = lights;
        this.lightmass = lightmass;
        this.blocked = blocked;
    }
    usable() { if (this.disposed)
        throw new RadianceError('INVALID_STATE', 'Lightmap registry disposed'); }
    current(r) { return r.sceneRevision === this.scene.getStaticRevision() && r.lightRevision === this.lights.getBakeRevision(); }
    checkJob(job, sceneRevision, lightRevision) {
        if (job.signal.aborted || this.job !== job || this.disposed)
            throw new RadianceError('WORKER_CANCELLED', 'Lightmap publication cancelled');
        if (sceneRevision !== this.scene.getStaticRevision() || lightRevision !== this.lights.getBakeRevision())
            throw new RadianceError('INVALID_STATE', 'Lightmap result stale');
    }
    async build(transport, settings = defaultLightmapSettings, options = {}, sourceUV = {}) {
        this.usable();
        if (this.blocked() || this.job || this.lightmass.diagnostics().state === 'building')
            throw new RadianceError('INVALID_STATE', 'Lighting build already active');
        if (options.signal?.aborted)
            throw new RadianceError('WORKER_CANCELLED', 'Lightmap build cancelled');
        const job = new AbortController(), abort = () => job.abort(), begin = performance.now();
        options.signal?.addEventListener('abort', abort, { once: true });
        this.job = job;
        this.status = 'building';
        this.progress = 0;
        this.error = null;
        this.builds++;
        this.planMs = this.fingerprintMs = this.transportWallMs = this.assemblyMs = 0;
        try {
            const sceneRevision = this.scene.getStaticRevision(), lightRevision = this.lights.getBakeRevision(), config = structuredClone(settings), uv = structuredClone(sourceUV);
            const plan = planAtlas(this.scene, config, uv), actual = planBakeWork(transport, plan.targets.length).settings;
            this.planMs = performance.now() - begin;
            const hashStart = performance.now();
            const fingerprint = await lightmapFingerprint(this.scene, this.lights);
            this.fingerprintMs = performance.now() - hashStart;
            this.checkJob(job, sceneRevision, lightRevision);
            const transportStart = performance.now();
            const samples = await this.lightmass.build(actual, { ...options, signal: job.signal, onProgress: f => { this.progress = f * .95; options.onProgress?.(this.progress); } }, plan.targets);
            this.transportWallMs = performance.now() - transportStart;
            this.checkJob(job, sceneRevision, lightRevision);
            const assemblyStart = performance.now();
            const maps = assembleAtlas(plan, samples.samples);
            this.assemblyMs = performance.now() - assemblyStart;
            const stationaryShadows = planStationaryShadows(this.lights.listBakeLights());
            const result = { schema: 'century-lightmaps/v1', fingerprint, sceneRevision, lightRevision, settings: config, transport: actual, sourceUV: uv, layout: plan.layout, coveredTexels: plan.targets.length, ...maps, ...(stationaryShadows.assignments.length || stationaryShadows.fallback.length ? { stationaryShadows } : {}) };
            this.checkJob(job, sceneRevision, lightRevision);
            const output = structuredClone(result);
            options.accept?.(output);
            this.result = result;
            this.published++;
            this.status = 'complete';
            this.progress = 1;
            this.totalMs = performance.now() - begin;
            return output;
        }
        catch (e) {
            if (this.job === job) {
                this.status = job.signal.aborted ? 'cancelled' : 'failed';
                this.error = e instanceof Error ? e.message : String(e);
                this.totalMs = performance.now() - begin;
            }
            throw e;
        }
        finally {
            options.signal?.removeEventListener('abort', abort);
            if (this.job === job)
                this.job = null;
        }
    }
    async importResult(text) {
        this.usable();
        if (this.blocked() || this.job || this.lightmass.diagnostics().state === 'building')
            throw new RadianceError('INVALID_STATE', 'Lighting build already active');
        if (text.length > 64 * 1024 * 1024)
            invalid('Lightmap import size exceeded');
        const job = new AbortController(), begin = performance.now();
        this.job = job;
        this.status = 'building';
        this.progress = 0;
        this.error = null;
        this.planMs = this.fingerprintMs = this.transportWallMs = this.assemblyMs = 0;
        try {
            const sceneRevision = this.scene.getStaticRevision(), lightRevision = this.lights.getBakeRevision(), r = JSON.parse(text);
            if (r.schema !== 'century-lightmaps/v1')
                invalid('Invalid lightmap schema');
            const plan = planAtlas(this.scene, r.settings, r.sourceUV), fingerprint = await lightmapFingerprint(this.scene, this.lights);
            this.checkJob(job, sceneRevision, lightRevision);
            if (r.fingerprint !== fingerprint || JSON.stringify(r.layout) !== JSON.stringify(plan.layout) || r.coveredTexels !== plan.targets.length || r.transport.samples !== plan.targets.length)
                invalid('Lightmap import scene or layout mismatch');
            planBakeWork(r.transport, plan.targets.length);
            const expected = planStationaryShadows(this.lights.listBakeLights()), hasShadows = expected.assignments.length > 0;
            if (JSON.stringify(r.stationaryShadows) !== JSON.stringify(hasShadows || expected.fallback.length ? expected : undefined))
                invalid('Lightmap stationary shadow assignment mismatch; rebuild required');
            const mask = r.stationaryVisibility;
            if (hasShadows) {
                if (!Array.isArray(mask) || mask.length !== plan.owners.length * 4)
                    invalid('Invalid stationary shadow texture size');
                for (let i = 0; i < mask.length; i++) {
                    const owner = plan.owners[i >>> 2], v = mask[i];
                    if ((v !== 0 && v !== 1) || (owner < 0 ? v !== 0 : v !== mask[plan.pixels[owner] * 4 + i % 4]))
                        invalid('Invalid stationary shadow texture value or dilation');
                }
            }
            else if (mask !== undefined)
                invalid('Unexpected stationary shadow texture');
            for (const map of [r.direct, r.indirect]) {
                if (!Array.isArray(map) || map.length !== plan.owners.length * 4)
                    invalid('Invalid lightmap texture size');
                for (let i = 0; i < map.length; i++) {
                    const v = map[i];
                    const owner = plan.owners[i >>> 2];
                    if (!Number.isFinite(v) || v < 0 || v > 65504 || (owner < 0 && v !== 0) || (i % 4 === 3 && v !== (owner < 0 ? 0 : 1)))
                        invalid('Invalid lightmap texture value');
                    if (owner >= 0 && v !== map[plan.pixels[owner] * 4 + i % 4])
                        invalid('Invalid lightmap dilation');
                }
            }
            this.result = { ...r, sceneRevision, lightRevision };
            this.published++;
            this.status = 'complete';
            this.progress = 1;
            this.totalMs = performance.now() - begin;
        }
        catch (e) {
            if (this.job === job) {
                this.status = job.signal.aborted ? 'cancelled' : 'failed';
                this.error = e instanceof Error ? e.message : String(e);
            }
            throw e;
        }
        finally {
            if (this.job === job)
                this.job = null;
        }
    }
    getResult() { this.usable(); return this.result ? structuredClone(this.result) : null; }
    hasBakedSky() { this.usable(); return !!this.result && this.current(this.result) && this.result.transport.bounces > 0 && this.lights.hasBakedSky(); }
    diagnostics() { this.usable(); const r = this.result; return { state: this.status, progress: this.progress, builds: this.builds, published: this.published, valid: !!r && this.current(r), width: r?.layout.width ?? 0, height: r?.layout.height ?? 0, charts: r?.layout.charts.length ?? 0, coveredTexels: r?.coveredTexels ?? 0, rgba16fBytes: r ? r.layout.width * r.layout.height * 8 * 2 : 0, stationaryShadowBytes: r?.stationaryVisibility ? r.layout.width * r.layout.height * 4 : 0, stationaryShadowChannels: structuredClone(r?.stationaryShadows?.assignments ?? []), stationaryShadowFallback: [...(r?.stationaryShadows?.fallback ?? [])], totalMs: this.totalMs, planMs: this.planMs, fingerprintMs: this.fingerprintMs, transportWallMs: this.transportWallMs, assemblyMs: this.assemblyMs, lastError: this.error }; }
    cancel() { this.usable(); this.job?.abort(); }
    reset() { this.usable(); this.job?.abort(); this.job = null; this.result = null; this.status = 'idle'; this.progress = 0; this.error = null; this.totalMs = this.planMs = this.fingerprintMs = this.transportWallMs = this.assemblyMs = 0; }
    dispose() { if (!this.disposed) {
        this.reset();
        this.disposed = true;
    } }
}
//# sourceMappingURL=LightmapRegistry.js.map