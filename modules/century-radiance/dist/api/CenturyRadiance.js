import { ReflectionRegistry } from '../environment/Environment.js';
import { IndirectLightingCache } from '../indirect/IndirectLightingCache.js';
import { LightmapRegistry } from '../lightmaps/LightmapRegistry.js';
import { LightmassController } from '../lightmass/LightmassController.js';
import { LightRegistry } from '../lighting/LightRegistry.js';
import { ShadowManager } from '../lighting/ShadowManager.js';
import { SceneRegistry } from '../scene/SceneRegistry.js';
import { asRadianceError, RadianceError } from '../core/RadianceError.js';
import { RadianceWorkerClient } from '../workers/RadianceWorkerClient.js';
export class CenturyRadiance {
    backend;
    options;
    scene;
    reflections = new ReflectionRegistry();
    lights;
    shadows;
    lightmass;
    lightmaps;
    indirect;
    state = 'idle';
    capabilities = null;
    generation = 0;
    initializeCalls = 0;
    resets = 0;
    contextLosses = 0;
    contextRestores = 0;
    lastError = null;
    worker = null;
    listenersAttached = false;
    restoreWhenAvailable = false;
    recoverContext;
    constructor(backend, options = {}) {
        this.backend = backend;
        this.options = options;
        this.recoverContext = options.recoverContext ?? true;
        this.scene = new SceneRegistry((buffer, options) => this.getWorker().buildGeometry(buffer, options));
        this.lights = new LightRegistry();
        this.shadows = new ShadowManager(this.lights, this.scene);
        this.lightmass = new LightmassController(this.scene, this.lights, (request, options) => this.getWorker().bakeLighting(request, options), () => this.indirect.isBuilding);
        this.lightmaps = new LightmapRegistry(this.scene, this.lights, this.lightmass, () => this.indirect.isBuilding);
        this.indirect = new IndirectLightingCache(this.scene, this.lights, (request, options) => this.getWorker().bakeVolume(request, options), () => this.lightmass.diagnostics().state === 'building' || this.lightmaps.diagnostics().state === 'building');
    }
    async initialize() {
        this.assertUsable();
        this.initializeCalls += 1;
        if (this.state === 'ready' && this.capabilities)
            return this.capabilities;
        if (this.state === 'context-lost')
            throw new RadianceError('CONTEXT_LOST', 'Cannot initialize while the WebGL2 context is lost');
        if (this.state === 'initializing')
            throw new RadianceError('INVALID_STATE', 'Century Radiance is already initializing');
        this.state = 'initializing';
        try {
            this.attachContextListeners();
            this.capabilities = this.backend.initialize();
            this.generation += 1;
            this.state = 'ready';
            this.lastError = null;
            return this.capabilities;
        }
        catch (error) {
            const radianceError = asRadianceError(error, 'BACKEND_INITIALIZATION_FAILED');
            this.state = radianceError.code === 'CONTEXT_LOST' ? 'context-lost' : 'idle';
            this.lastError = radianceError;
            throw radianceError;
        }
    }
    async reset() {
        this.assertUsable();
        this.reflections.reset();
        this.indirect.reset();
        this.lightmaps.reset();
        this.lightmass.reset();
        this.backend.reset();
        this.scene.reset();
        this.lights.reset();
        this.shadows.reset();
        this.worker?.dispose();
        this.worker = null;
        this.capabilities = null;
        this.restoreWhenAvailable = false;
        if (this.state !== 'context-lost')
            this.state = 'idle';
        this.resets += 1;
        this.lastError = null;
    }
    runWorkerDiagnostic(buffer, options = {}) {
        if (this.state !== 'ready') {
            return Promise.reject(new RadianceError('INVALID_STATE', 'Century Radiance must be ready before running Worker diagnostics'));
        }
        if (!this.options.workerFactory) {
            return Promise.reject(new RadianceError('WORKER_UNAVAILABLE', 'No Worker factory was provided'));
        }
        try {
            const worker = this.getWorker();
            return worker.runTransferDiagnostic(buffer, options).catch((error) => {
                if (this.worker === worker && worker.getDiagnostics().state === 'failed') {
                    this.lastError = asRadianceError(error, 'WORKER_FAILED');
                }
                throw error;
            });
        }
        catch (error) {
            const failure = asRadianceError(error, 'WORKER_UNAVAILABLE');
            this.lastError = failure;
            return Promise.reject(failure);
        }
    }
    getDiagnostics() {
        return Object.freeze({
            state: this.state,
            generation: this.generation,
            initializeCalls: this.initializeCalls,
            resets: this.resets,
            contextLosses: this.contextLosses,
            contextRestores: this.contextRestores,
            lastError: this.lastError ? { code: this.lastError.code, message: this.lastError.message } : null,
            capabilities: this.capabilities,
            backend: this.backend.getDiagnostics(),
            worker: this.worker?.getDiagnostics() ?? null,
        });
    }
    dispose() {
        if (this.state === 'disposed')
            return;
        this.reflections.dispose();
        this.indirect.dispose();
        this.lightmaps.dispose();
        this.lightmass.dispose();
        this.detachContextListeners();
        this.worker?.dispose();
        this.worker = null;
        this.shadows.reset();
        this.lights.dispose();
        this.scene.dispose();
        this.backend.dispose();
        this.capabilities = null;
        this.state = 'disposed';
    }
    getWorker() {
        if (this.state !== 'ready')
            throw new RadianceError('INVALID_STATE', 'Radiance must be ready for Worker operations');
        if (!this.options.workerFactory)
            throw new RadianceError('WORKER_UNAVAILABLE', 'No Worker factory was provided');
        if (this.worker?.getDiagnostics().state === 'failed') {
            this.worker.dispose();
            this.worker = null;
        }
        return this.worker ??= new RadianceWorkerClient(this.options.workerFactory());
    }
    handleContextLost = (event) => {
        if (this.state === 'disposed')
            return;
        if ('preventDefault' in event)
            event.preventDefault();
        this.restoreWhenAvailable = this.state === 'ready' || this.state === 'initializing';
        this.indirect.cancel();
        this.lightmaps.cancel();
        this.lightmass.cancel();
        this.backend.contextLost();
        this.shadows.invalidate();
        this.worker?.dispose();
        this.worker = null;
        this.capabilities = null;
        this.state = 'context-lost';
        this.contextLosses += 1;
        this.lastError = new RadianceError('CONTEXT_LOST', 'WebGL2 context was lost');
    };
    handleContextRestored = () => {
        if (this.state === 'disposed')
            return;
        this.contextRestores += 1;
        this.state = 'idle';
        if (this.restoreWhenAvailable && this.recoverContext)
            void this.initialize().catch(() => undefined);
        this.restoreWhenAvailable = false;
    };
    attachContextListeners() {
        if (this.listenersAttached)
            return;
        const target = this.backend.getContextEventTarget?.();
        if (!target)
            return;
        target.addEventListener('webglcontextlost', this.handleContextLost);
        target.addEventListener('webglcontextrestored', this.handleContextRestored);
        this.listenersAttached = true;
    }
    detachContextListeners() {
        if (!this.listenersAttached)
            return;
        const target = this.backend.getContextEventTarget?.();
        target?.removeEventListener('webglcontextlost', this.handleContextLost);
        target?.removeEventListener('webglcontextrestored', this.handleContextRestored);
        this.listenersAttached = false;
    }
    assertUsable() {
        if (this.state === 'disposed')
            throw new RadianceError('INVALID_STATE', 'Century Radiance is disposed');
    }
}
//# sourceMappingURL=CenturyRadiance.js.map