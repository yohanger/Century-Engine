import type { BakeWorkerOptions } from '../workers/RadianceWorkerClient.js';
import { SceneRegistry } from '../scene/SceneRegistry.js';
import type { LightRegistry } from '../lighting/LightRegistry.js';
import type { BakeOptions } from '../lightmass/LightmassController.js';
import { type BakeSettings } from '../lightmass/Types.js';
import type { TransferDiagnosticResult } from '../api/RadianceOptions.js';
import { type Bounds } from '../spatial/Math.js';
import { type VolumeSettings, type VolumeResult, type VolumeRequest } from './Volume.js';
export interface PublishedVolume extends VolumeResult {
    readonly fingerprint: string;
}
interface IndirectBuildOptions extends BakeOptions {
    readonly stage?: (result: PublishedVolume, publish: () => void) => void;
}
type VolumeWorker = (request: VolumeRequest, options: BakeWorkerOptions) => Promise<TransferDiagnosticResult>;
export declare class IndirectLightingCache {
    private readonly scene;
    private readonly lights;
    private readonly worker;
    private readonly blocked;
    private result;
    private job;
    private disposed;
    private state;
    private progress;
    private builds;
    private published;
    private error;
    private totalMs;
    private entries;
    private hits;
    private misses;
    private lookupMs;
    constructor(scene: SceneRegistry, lights: LightRegistry, worker: VolumeWorker, blocked?: () => boolean);
    hasBakedSky(): boolean;
    get isValid(): boolean;
    get receiverRevision(): number;
    receiverChangesSince(revision: number): {
        revision: number;
        ids: string[] | null;
        transformsOnly: boolean;
    };
    get publicationCount(): number;
    get isBuilding(): boolean;
    private usable;
    private current;
    private check;
    private execute;
    build(input: BakeSettings, volume: VolumeSettings, options?: IndirectBuildOptions): Promise<PublishedVolume>;
    private validate;
    importResult(text: string, options?: BakeOptions & {
        readonly expectedBounds?: Bounds;
    }): Promise<PublishedVolume>;
    isReceiver(id: string): boolean;
    sample(id: string): readonly number[] | null;
    release(id: string): void;
    getResult(): PublishedVolume | null;
    diagnostics(): {
        state: "idle" | "failed" | "cancelled" | "building" | "complete";
        progress: number;
        builds: number;
        published: number;
        valid: boolean;
        probes: number;
        usableProbes: number;
        safeCells: number;
        packedBytes: number;
        cacheEntries: number;
        hits: number;
        misses: number;
        lookupMs: number;
        totalMs: number;
        stats: {
            rays: number;
            hits: number;
            occluded: number;
            lightTests: number;
            trajectories: number;
            totalMs: number;
        } | null;
        lastError: string | null;
    };
    cancel(): void;
    reset(): void;
    dispose(): void;
}
export {};
//# sourceMappingURL=IndirectLightingCache.d.ts.map