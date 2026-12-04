import { SceneRegistry } from '../scene/SceneRegistry.js';
import { type VolumeLayout, type VolumeSettings } from '../indirect/Volume.js';
export type SkyVisibility = readonly [number, number, number, number, number, number];
export interface EnvironmentVisibility {
    readonly revision: number;
    readonly layout: VolumeLayout;
    readonly usable: readonly number[];
    readonly cells: readonly number[];
    readonly coefficients: Float32Array;
    readonly surfaces: ReadonlyMap<string, SkyVisibility>;
    readonly rays: number;
}
/** A bounded visibility field independent of radiance and camera; all rays use a static snapshot. */
export declare function buildEnvironmentVisibility(scene: SceneRegistry, settings: VolumeSettings, checkpoint?: () => Promise<void>): Promise<EnvironmentVisibility>;
export declare function sampleEnvironmentVisibility(field: EnvironmentVisibility | null, scene: SceneRegistry, id: string): SkyVisibility;
//# sourceMappingURL=Visibility.d.ts.map