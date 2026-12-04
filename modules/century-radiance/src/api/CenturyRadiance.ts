import { ReflectionRegistry } from '../environment/Environment.js';
import { IndirectLightingCache } from '../indirect/IndirectLightingCache.js';
import { LightmapRegistry } from '../lightmaps/LightmapRegistry.js';
import { LightmassController } from '../lightmass/LightmassController.js';
import { LightRegistry } from '../lighting/LightRegistry.js';
import { ShadowManager } from '../lighting/ShadowManager.js';
import { SceneRegistry } from '../scene/SceneRegistry.js';
import { asRadianceError, RadianceError } from '../core/RadianceError.js';
import type { WebGL2Capabilities } from '../core/RadianceCapabilities.js';
import type { RadianceLifecycleState } from '../core/RadianceLifecycle.js';
import type { RadianceBackend } from '../graphics/RadianceBackend.js';
import { RadianceWorkerClient } from '../workers/RadianceWorkerClient.js';
import type {
  CenturyRadianceOptions,
  TransferDiagnosticOptions,
  TransferDiagnosticResult,
} from './RadianceOptions.js';
import type { RadianceDiagnostics } from './RadianceDiagnostics.js';

export class CenturyRadiance {
  readonly scene: SceneRegistry;
  readonly reflections=new ReflectionRegistry();
  readonly lights: LightRegistry;
  readonly shadows: ShadowManager;
  readonly lightmass: LightmassController;
  readonly lightmaps: LightmapRegistry;
  readonly indirect: IndirectLightingCache;
  private state: RadianceLifecycleState = 'idle';
  private capabilities: WebGL2Capabilities | null = null;
  private generation = 0;
  private initializeCalls = 0;
  private resets = 0;
  private contextLosses = 0;
  private contextRestores = 0;
  private lastError: RadianceError | null = null;
  private worker: RadianceWorkerClient | null = null;
  private listenersAttached = false;
  private restoreWhenAvailable = false;
  private readonly recoverContext: boolean;

  constructor(
    private readonly backend: RadianceBackend,
    private readonly options: CenturyRadianceOptions = {},
  ) {
    this.recoverContext = options.recoverContext ?? true;
    this.scene = new SceneRegistry((buffer, options) => this.getWorker().buildGeometry(buffer, options));
    this.lights = new LightRegistry();
    this.shadows = new ShadowManager(this.lights, this.scene);
    this.lightmass = new LightmassController(this.scene,this.lights,(request,options)=>this.getWorker().bakeLighting(request,options),()=>this.indirect.isBuilding);
    this.lightmaps = new LightmapRegistry(this.scene,this.lights,this.lightmass,()=>this.indirect.isBuilding);
    this.indirect=new IndirectLightingCache(this.scene,this.lights,(request,options)=>this.getWorker().bakeVolume(request,options),()=>this.lightmass.diagnostics().state==='building'||this.lightmaps.diagnostics().state==='building');
  }

  async initialize(): Promise<WebGL2Capabilities> {
    this.assertUsable();
    this.initializeCalls += 1;
    if (this.state === 'ready' && this.capabilities) return this.capabilities;
    if (this.state === 'context-lost') throw new RadianceError('CONTEXT_LOST', 'Cannot initialize while the WebGL2 context is lost');
    if (this.state === 'initializing') throw new RadianceError('INVALID_STATE', 'Century Radiance is already initializing');
    this.state = 'initializing';
    try {
      this.attachContextListeners();
      this.capabilities = this.backend.initialize();
      this.generation += 1;
      this.state = 'ready';
      this.lastError = null;
      return this.capabilities;
    } catch (error) {
      const radianceError = asRadianceError(error, 'BACKEND_INITIALIZATION_FAILED');
      this.state = radianceError.code === 'CONTEXT_LOST' ? 'context-lost' : 'idle';
      this.lastError = radianceError;
      throw radianceError;
    }
  }

  async reset(): Promise<void> {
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
    if (this.state !== 'context-lost') this.state = 'idle';
    this.resets += 1;
    this.lastError = null;
  }

  runWorkerDiagnostic(
    buffer: ArrayBuffer,
    options: TransferDiagnosticOptions = {},
  ): Promise<TransferDiagnosticResult> {
    if (this.state !== 'ready') {
      return Promise.reject(new RadianceError('INVALID_STATE', 'Century Radiance must be ready before running Worker diagnostics'));
    }
    if (!this.options.workerFactory) {
      return Promise.reject(new RadianceError('WORKER_UNAVAILABLE', 'No Worker factory was provided'));
    }
    try {
      const worker = this.getWorker();
      return worker.runTransferDiagnostic(buffer, options).catch((error: unknown) => {
        if (this.worker === worker && worker.getDiagnostics().state === 'failed') {
          this.lastError = asRadianceError(error, 'WORKER_FAILED');
        }
        throw error;
      });
    } catch (error) {
      const failure = asRadianceError(error, 'WORKER_UNAVAILABLE');
      this.lastError = failure;
      return Promise.reject(failure);
    }
  }

  getDiagnostics(): RadianceDiagnostics {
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

  dispose(): void {
    if (this.state === 'disposed') return;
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

  private getWorker(): RadianceWorkerClient {
    if(this.state !== 'ready') throw new RadianceError('INVALID_STATE', 'Radiance must be ready for Worker operations');
    if(!this.options.workerFactory) throw new RadianceError('WORKER_UNAVAILABLE', 'No Worker factory was provided');
    if(this.worker?.getDiagnostics().state === 'failed') {this.worker.dispose();this.worker=null;}
    return this.worker ??= new RadianceWorkerClient(this.options.workerFactory());
  }

  private readonly handleContextLost = (event: Event): void => {
    if (this.state === 'disposed') return;
    if ('preventDefault' in event) event.preventDefault();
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

  private readonly handleContextRestored = (): void => {
    if (this.state === 'disposed') return;
    this.contextRestores += 1;
    this.state = 'idle';
    if (this.restoreWhenAvailable && this.recoverContext) void this.initialize().catch(() => undefined);
    this.restoreWhenAvailable = false;
  };

  private attachContextListeners(): void {
    if (this.listenersAttached) return;
    const target = this.backend.getContextEventTarget?.();
    if (!target) return;
    target.addEventListener('webglcontextlost', this.handleContextLost);
    target.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.listenersAttached = true;
  }

  private detachContextListeners(): void {
    if (!this.listenersAttached) return;
    const target = this.backend.getContextEventTarget?.();
    target?.removeEventListener('webglcontextlost', this.handleContextLost);
    target?.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.listenersAttached = false;
  }

  private assertUsable(): void {
    if (this.state === 'disposed') throw new RadianceError('INVALID_STATE', 'Century Radiance is disposed');
  }
}
