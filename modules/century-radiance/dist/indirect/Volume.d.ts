import type { SkyLight } from '../environment/Environment.js';
import { type BakeSettings } from '../lightmass/Types.js';
import type { StaticSceneSnapshot, SceneRegistry } from '../scene/SceneRegistry.js';
import type { LightDescriptor } from '../lighting/LightRegistry.js';
import { type Bounds, type Vec3 } from '../spatial/Math.js';
export interface VolumeSettings {
    readonly bounds: Bounds;
    readonly spacing: number;
    readonly maxProbes: number;
    readonly maxBytes: number;
}
export interface VolumeLayout {
    readonly bounds: Bounds;
    readonly dimensions: Vec3;
    readonly step: Vec3;
    readonly probes: number;
    readonly cells: number;
}
export interface VolumeRequest {
    readonly sky?: SkyLight;
    readonly scene: StaticSceneSnapshot;
    readonly lights: readonly LightDescriptor[];
    readonly lightRevision: number;
    readonly settings: BakeSettings;
    readonly volume: VolumeSettings;
}
export interface VolumeResult {
    readonly schema: 'century-indirect-volume/v1';
    readonly sceneRevision: number;
    readonly lightRevision: number;
    readonly settings: BakeSettings;
    readonly volume: VolumeSettings;
    readonly layout: VolumeLayout;
    readonly coefficients: readonly number[];
    readonly usable: readonly number[];
    readonly cells: readonly number[];
    readonly stats: {
        readonly rays: number;
        readonly hits: number;
        readonly occluded: number;
        readonly lightTests: number;
        readonly trajectories: number;
        readonly totalMs: number;
    };
}
export declare const defaultVolumeSettings: VolumeSettings;
/** El volumen de importancia delimita receptores de sondas, no la geometría emisora u oclusora. */
export declare function resolveVolumeSettings(config: Pick<VolumeSettings, 'spacing' | 'maxProbes' | 'maxBytes'>, receiverBounds: readonly Bounds[], importance?: Bounds | null): VolumeSettings;
export declare function planVolume(v: VolumeSettings): VolumeLayout;
/** Fit the grid to a transport limit while keeping the receiver region fixed. */
export declare function prepareVolumeSettings(receiverBounds: readonly Bounds[], importance: Bounds | null | undefined, probeLimit: number): VolumeSettings;
export declare function volumeTransport(settings: BakeSettings, layout: VolumeLayout): BakeSettings;
export declare function probeIndex(l: VolumeLayout, x: number, y: number, z: number): number;
export declare function cellIndex(l: VolumeLayout, x: number, y: number, z: number): number;
export declare function probePoint(l: VolumeLayout, i: number): Vec3;
export declare function cellCorners(l: VolumeLayout, x: number, y: number, z: number): number[];
export declare function classifyVolume(scene: SceneRegistry, l: VolumeLayout, checkpoint: (fraction: number) => Promise<void>): Promise<{
    usable: number[];
    cells: number[];
}>;
export declare function shBasis(d: Vec3): readonly number[];
export declare function accumulateSH(c: number[], direction: Vec3, radiance: Vec3, weight: number): void;
export declare function evaluateIrradiance(c: readonly number[], normal: Vec3): Vec3;
type VolumeQuery = Pick<VolumeResult, 'layout'> & {
    readonly usable: ArrayLike<number>;
    readonly cells: ArrayLike<number>;
};
export interface VolumeStencil {
    readonly bounds: Bounds;
    readonly probes: readonly number[];
    readonly weights: readonly number[];
    readonly safe: boolean;
}
export declare function volumeStencil(r: VolumeQuery, p: Vec3): VolumeStencil | null;
export declare function interpolateVolume(r: VolumeQuery & {
    readonly coefficients: ArrayLike<number>;
}, p: Vec3): number[] | null;
export {};
//# sourceMappingURL=Volume.d.ts.map