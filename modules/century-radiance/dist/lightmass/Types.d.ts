import type { SkyLight } from '../environment/Environment.js';
import type { LightDescriptor } from '../lighting/LightRegistry.js';
import type { StaticSceneSnapshot } from '../scene/SceneRegistry.js';
import { type Bounds, type Vec3 } from '../spatial/Math.js';
export type BakeQuality = 'Preview' | 'Medium' | 'High' | 'Production';
export { bakePresets } from './WorkPolicy.js';
export interface BakeSettings {
    readonly samples: number;
    readonly rays: number;
    readonly bounces: number;
    readonly seed: number;
    readonly maxRays: number;
    readonly maxLightTests: number;
    readonly importance: Bounds | null;
    readonly importanceWeight: number;
}
export declare function bakeSettings(quality?: BakeQuality, overrides?: Partial<BakeSettings>): BakeSettings;
export interface BakeWorkPlan {
    readonly settings: BakeSettings;
    readonly samplesPerBatch: number;
    readonly batches: readonly {
        readonly start: number;
        readonly end: number;
    }[];
    readonly primaryUpperBound: number;
    readonly minimumPrimaryRays: number;
}
/** Conserva el presupuesto total real y valida la cota primaria por intervalo. */
export declare function planBakeWork(input: BakeSettings, samples: number, activeSamples?: number): BakeWorkPlan;
export interface BakeTarget {
    readonly primitiveId: string;
    readonly triangle: number;
    readonly barycentric: Vec3;
}
export interface BakeRequest {
    readonly sky?: SkyLight;
    readonly targets?: readonly BakeTarget[];
    readonly scene: StaticSceneSnapshot;
    readonly lights: readonly LightDescriptor[];
    readonly lightRevision: number;
    readonly settings: BakeSettings;
}
export interface SurfaceSample {
    readonly primitiveId: string;
    readonly triangle: number;
    readonly barycentric: Vec3;
    readonly point: Vec3;
    readonly normal: Vec3;
    readonly direct: Vec3;
    readonly indirect: Vec3;
    readonly emission: Vec3;
    readonly stationaryVisibility?: readonly [number, number, number, number];
}
export interface BakeStats {
    readonly rays: number;
    readonly hits: number;
    readonly occluded: number;
    readonly lightTests: number;
    readonly trajectories: number;
    readonly surfaceTriangles: number;
    readonly importanceSamples: number;
    readonly prepareMs: number;
    readonly transportMs: number;
}
export interface BakeResult {
    readonly schema: 'century-lightmass/v1';
    readonly sceneRevision: number;
    readonly lightRevision: number;
    readonly settings: BakeSettings;
    readonly samples: readonly SurfaceSample[];
    readonly stats: BakeStats;
}
//# sourceMappingURL=Types.d.ts.map