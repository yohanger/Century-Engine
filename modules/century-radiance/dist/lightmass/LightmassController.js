import { opticalGeometryBytes } from '../spatial/Geometry.js';
import { opticalMaterialBytes } from '../scene/OpticalMaterial.js';
import { bakeWorkLimits } from './WorkPolicy.js';
import { RadianceError } from '../core/RadianceError.js';
import { planStationaryShadows } from '../lighting/LightRegistry.js';
import { finite, invalid } from '../spatial/Math.js';
import { bakeSettings, planBakeWork } from './Types.js';
export class LightmassController {
    scene;
    lights;
    worker;
    blocked;
    job = null;
    result = null;
    status = 'idle';
    progress = 0;
    builds = 0;
    published = 0;
    discarded = 0;
    resultBytes = 0;
    snapshotBytes = 0;
    snapshotMs = 0;
    workerWallMs = 0;
    publicationMs = 0;
    totalMs = 0;
    lastError = null;
    disposed = false;
    constructor(scene, lights, worker, blocked = () => false) {
        this.scene = scene;
        this.lights = lights;
        this.worker = worker;
        this.blocked = blocked;
    }
    usable() { if (this.disposed)
        throw new RadianceError('INVALID_STATE', 'Lightmass disposed'); }
    current(result) { return result.sceneRevision === this.scene.getStaticRevision() && result.lightRevision === this.lights.getBakeRevision(); }
    async build(input, options = {}, targets) {
        this.usable();
        if (this.job || this.blocked())
            throw new RadianceError('INVALID_STATE', 'Lightmass already building');
        const settings = targets ? planBakeWork(input, input.samples).settings : bakeSettings('Preview', input), controller = new AbortController();
        if (targets && targets.length !== settings.samples)
            invalid('Invalid target count');
        const abort = () => controller.abort();
        if (options.signal?.aborted)
            throw new RadianceError('WORKER_CANCELLED', 'Lightmass cancelled');
        options.signal?.addEventListener('abort', abort, { once: true });
        this.job = controller;
        this.status = 'building';
        this.progress = 0;
        this.lastError = null;
        this.builds++;
        this.snapshotBytes = this.snapshotMs = this.workerWallMs = this.publicationMs = this.totalMs = 0;
        const begin = performance.now();
        try {
            const scene = this.scene.createStaticSnapshot(), lights = this.lights.listBakeLights(), lightRevision = this.lights.getBakeRevision();
            if (lights.length > 256)
                invalid('Bake light count exceeds 256');
            const expected = targets ? structuredClone(targets) : undefined;
            const sky = this.lights.getBakedSky();
            const request = { scene, lights, lightRevision, settings, ...(sky ? { sky } : {}), ...(expected ? { targets: expected } : {}) };
            const ids = new Map(scene.primitives.map(p => [p.id, this.scene.getTriangleCount(p.id)]));
            this.snapshotBytes = scene.geometries.reduce((n, g) => n + g.geometry.byteLength + g.tree.byteLength + opticalGeometryBytes(g), 0) + scene.materials.reduce((n, m) => n + opticalMaterialBytes(m.descriptor), 0);
            this.snapshotMs = performance.now() - begin;
            const workerBegin = performance.now();
            const response = await this.worker(request, { idleTimeoutMs: 120_000, ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}), signal: controller.signal, onProgress: f => { if (this.job === controller) {
                    this.progress = Math.max(this.progress, Math.min(f, 0.99));
                    options.onProgress?.(this.progress);
                } } });
            if (controller.signal.aborted || this.job !== controller || this.disposed)
                throw new RadianceError('WORKER_CANCELLED', 'Lightmass publication cancelled');
            this.workerWallMs = performance.now() - workerBegin;
            const publishBegin = performance.now();
            if (response.bytes !== response.buffer.byteLength || response.bytes > bakeWorkLimits.resultBytes)
                invalid('Invalid Lightmass response size');
            const result = JSON.parse(new TextDecoder().decode(response.buffer));
            if (result.schema !== 'century-lightmass/v1' || result.sceneRevision !== scene.revision || result.lightRevision !== lightRevision || JSON.stringify(result.settings) !== JSON.stringify(settings) || result.samples.length !== settings.samples)
                invalid('Invalid Lightmass result identity');
            const shadowChannels = expected ? planStationaryShadows(lights).assignments.length : 0;
            const stats = result.stats;
            if (!Object.values(stats).every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0) || stats.rays > settings.maxRays || stats.lightTests > settings.maxLightTests || stats.hits > stats.rays || stats.occluded > stats.hits || stats.importanceSamples > settings.samples || stats.trajectories !== (settings.bounces ? settings.samples * settings.rays : 0))
                invalid('Invalid Lightmass result counters');
            for (const [i, sample] of result.samples.entries()) {
                const target = expected?.[i];
                if (target && (sample.primitiveId !== target.primitiveId || sample.triangle !== target.triangle || sample.barycentric.some((v, k) => Math.abs(v - target.barycentric[k]) > 1e-9)))
                    invalid('Invalid explicit bake result target');
                const visibility = sample.stationaryVisibility;
                if (shadowChannels ? (!Array.isArray(visibility) || visibility.length !== 4 || visibility.some(v => v !== 0 && v !== 1)) : visibility !== undefined)
                    invalid('Invalid Lightmass stationary visibility');
                const count = ids.get(sample.primitiveId);
                if (count === undefined || !Number.isSafeInteger(sample.triangle) || sample.triangle < 0 || sample.triangle >= count)
                    invalid('Invalid Lightmass surface identity');
                for (const v of [sample.barycentric, sample.point, sample.normal, sample.direct, sample.indirect, sample.emission])
                    if (v.length !== 3 || !finite(v))
                        invalid('Invalid Lightmass surface values');
                if ([...sample.barycentric, ...sample.direct, ...sample.indirect, ...sample.emission].some(v => v < 0) || Math.abs(sample.barycentric.reduce((a, b) => a + b, 0) - 1) > 1e-6 || Math.abs(Math.hypot(...sample.normal) - 1) > 1e-6)
                    invalid('Invalid Lightmass surface energy or orientation');
            }
            if (!this.current(result))
                throw new RadianceError('INVALID_STATE', 'Lightmass result stale: scene or light revision changed');
            this.result = result;
            this.resultBytes = response.bytes;
            this.published++;
            this.progress = 1;
            this.status = 'complete';
            this.publicationMs = performance.now() - publishBegin;
            this.totalMs = performance.now() - begin;
            return structuredClone(result);
        }
        catch (error) {
            if (this.job === controller) {
                this.discarded++;
                this.status = controller.signal.aborted ? 'cancelled' : 'failed';
                this.lastError = error instanceof Error ? error.message : String(error);
                this.totalMs = performance.now() - begin;
            }
            throw error;
        }
        finally {
            options.signal?.removeEventListener('abort', abort);
            if (this.job === controller)
                this.job = null;
        }
    }
    cancel() { this.usable(); this.job?.abort(); }
    getResult() { this.usable(); return this.result ? structuredClone(this.result) : null; }
    getPreviewSamples(limit = 2048) {
        this.usable();
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > bakeWorkLimits.samplesPerBatch)
            invalid('Invalid preview sample limit');
        const samples = this.result?.samples ?? [], stride = Math.max(1, Math.ceil(samples.length / limit));
        return structuredClone(samples.filter((_, i) => i % stride === 0));
    }
    diagnostics() { this.usable(); return { state: this.status, progress: this.progress, builds: this.builds, published: this.published, discarded: this.discarded, valid: this.result !== null && this.current(this.result), result: this.result ? { sceneRevision: this.result.sceneRevision, lightRevision: this.result.lightRevision, settings: structuredClone(this.result.settings), samples: this.result.samples.length, stats: { ...this.result.stats }, encodedBytes: this.resultBytes } : null, snapshotBytes: this.snapshotBytes, snapshotMs: this.snapshotMs, workerWallMs: this.workerWallMs, publicationMs: this.publicationMs, totalMs: this.totalMs, lastError: this.lastError }; }
    reset() { this.usable(); this.job?.abort(); this.job = null; this.result = null; this.status = 'idle'; this.progress = 0; this.lastError = null; this.resultBytes = this.snapshotBytes = this.snapshotMs = this.workerWallMs = this.publicationMs = this.totalMs = 0; }
    dispose() { if (!this.disposed) {
        this.reset();
        this.disposed = true;
    } }
}
//# sourceMappingURL=LightmassController.js.map