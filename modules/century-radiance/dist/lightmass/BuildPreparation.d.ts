import { type VolumeSettings } from '../indirect/Volume.js';
import { type LightRegistry } from '../lighting/LightRegistry.js';
import { type LightmapSettings, type TriangleUV } from '../lightmaps/Atlas.js';
import type { SceneRegistry } from '../scene/SceneRegistry.js';
import { type Bounds } from '../spatial/Math.js';
import type { BakeSettings } from './Types.js';
export interface LightingBuildRequest {
    readonly transport: BakeSettings;
    readonly atlas?: {
        readonly maxTextureSize: number;
        readonly sourceUV: Readonly<Record<string, readonly TriangleUV[]>>;
    };
    readonly indirect?: {
        readonly importance?: Bounds | null;
    };
}
export interface LightingBuildPlan {
    readonly lightmaps: {
        readonly settings: LightmapSettings;
        readonly transport: BakeSettings;
    } | null;
    readonly indirect: {
        readonly settings: VolumeSettings;
        readonly transport: BakeSettings;
    } | null;
}
/** Prepare bounded work using the optical scene and the same light policy as the worker. */
export declare function prepareLightingBuild(scene: SceneRegistry, lights: LightRegistry, request: LightingBuildRequest): LightingBuildPlan;
/** Environment visibility uses the same spatial planning without a diffuse transport request. */
export declare function prepareSceneVolume(scene: SceneRegistry, importance?: Bounds | null, probeLimit?: number): VolumeSettings;
//# sourceMappingURL=BuildPreparation.d.ts.map