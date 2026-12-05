import type { SceneRegistry } from '../scene/SceneRegistry.js';
import { type StationaryShadowPlan, type LightRegistry } from '../lighting/LightRegistry.js';
import type { LightmassController, BakeOptions } from '../lightmass/LightmassController.js';
import { type BakeSettings } from '../lightmass/Types.js';
import { type LightmapSettings, type AtlasLayout, type TriangleUV } from './Atlas.js';
export interface LightmapResult {
    readonly schema: 'century-lightmaps/v1';
    readonly fingerprint: string;
    readonly sceneRevision: number;
    readonly lightRevision: number;
    readonly layout: AtlasLayout;
    readonly settings: LightmapSettings;
    readonly transport: BakeSettings;
    readonly sourceUV: Readonly<Record<string, readonly TriangleUV[]>>;
    readonly direct: readonly number[];
    readonly indirect: readonly number[];
    readonly coveredTexels: number;
    readonly stationaryShadows?: StationaryShadowPlan;
    readonly stationaryVisibility?: readonly number[];
}
interface LightmapBuildOptions extends BakeOptions {
    readonly accept?: (result: LightmapResult) => void;
}
export { staticLightingFingerprint as lightmapFingerprint } from '../lightmass/SceneFingerprint.js';
export declare class LightmapRegistry {
    private readonly scene;
    private readonly lights;
    private readonly lightmass;
    private readonly blocked;
    private result;
    private job;
    private disposed;
    private published;
    private builds;
    private status;
    private error;
    private totalMs;
    private planMs;
    private fingerprintMs;
    private transportWallMs;
    private assemblyMs;
    private progress;
    constructor(scene: SceneRegistry, lights: LightRegistry, lightmass: LightmassController, blocked?: () => boolean);
    private usable;
    private current;
    private checkJob;
    build(transport: BakeSettings, settings?: LightmapSettings, options?: LightmapBuildOptions, sourceUV?: Readonly<Record<string, readonly TriangleUV[]>>): Promise<LightmapResult>;
    importResult(text: string): Promise<void>;
    getResult(): LightmapResult | null;
    hasBakedSky(): boolean;
    diagnostics(): {
        state: "idle" | "failed" | "cancelled" | "building" | "complete";
        progress: number;
        builds: number;
        published: number;
        valid: boolean;
        width: number;
        height: number;
        charts: number;
        coveredTexels: number;
        rgba16fBytes: number;
        stationaryShadowBytes: number;
        stationaryShadowChannels: readonly import("../lighting/LightRegistry.js").StationaryShadowAssignment[];
        stationaryShadowFallback: string[];
        totalMs: number;
        planMs: number;
        fingerprintMs: number;
        transportWallMs: number;
        assemblyMs: number;
        lastError: string | null;
    };
    cancel(): void;
    reset(): void;
    dispose(): void;
}
//# sourceMappingURL=LightmapRegistry.d.ts.map