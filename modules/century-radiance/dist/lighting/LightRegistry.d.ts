import { type SkyLight } from '../environment/Environment.js';
import type { Mobility, SceneRegistry } from '../scene/SceneRegistry.js';
import { type Vec3, type Bounds } from '../spatial/Math.js';
export type LightKind = 'Directional' | 'Point' | 'Spot';
export interface LightDescriptor {
    readonly id: string;
    readonly kind: LightKind;
    readonly mobility: Mobility;
    readonly color: Vec3;
    readonly intensity: number;
    /** Stable source intensity for precomputed lighting while the live emitter animates. */
    readonly bakeIntensity?: number;
    readonly position: Vec3;
    readonly direction: Vec3;
    readonly range: number;
    readonly decay?: 1 | 2;
    readonly shadowNear?: number;
    readonly shadowFar?: number;
    readonly innerAngle: number;
    readonly outerAngle: number;
    readonly enabled: boolean;
    readonly castShadow: boolean;
    readonly shadowExtent: number;
    readonly shadowResolution?: number;
    readonly shadowBias: number;
    readonly shadowNormalBias: number;
    readonly priority: number;
    readonly rasterOnly?: boolean;
}
export interface LightPolicy {
    readonly direct: 'preview-dynamic' | 'dynamic' | 'none';
    readonly bakeDirectEligible: boolean;
    readonly bakeIndirectEligible: boolean;
}
export declare function transportLightDescriptor(d: LightDescriptor): LightDescriptor;
/** Las propiedades mutables de un emisor se deciden por su movilidad, no por el consumidor. */
export declare function runtimeLightPropertyAllowed(mobility: Mobility, property: keyof LightDescriptor): boolean;
export declare function lightPolicy(d: LightDescriptor): LightPolicy;
export declare function lightShadowClip(d: LightDescriptor): {
    near: number;
    far: number;
};
export declare function influenceBounds(d: LightDescriptor): Bounds | null;
export declare function affectsBounds(d: LightDescriptor, b: Bounds): boolean;
export interface StationaryShadowAssignment {
    readonly id: string;
    readonly channel: 0 | 1 | 2 | 3;
}
export interface StationaryShadowPlan {
    readonly assignments: readonly StationaryShadowAssignment[];
    readonly fallback: readonly string[];
}
export declare function planStationaryShadows(lights: readonly LightDescriptor[]): StationaryShadowPlan;
export declare function sampleDirect(d: LightDescriptor, point: Vec3, normal: Vec3): Vec3;
export declare class LightRegistry {
    private readonly entries;
    private readonly bakedEntries;
    private revision;
    private bakeRevision;
    private disposed;
    private enabled;
    private sky;
    private bakedSky;
    private skyRevision;
    hasSky(): boolean;
    getSkyRevision(): number;
    setSky(input: SkyLight | null, mode?: 'authoring' | 'runtime'): void;
    getBakedSky(): SkyLight | null;
    hasBakedSky(): boolean;
    getSky(): SkyLight | null;
    private usable;
    set(d: LightDescriptor, mode?: 'authoring' | 'runtime' | 'preview'): void;
    get(id: string): LightDescriptor | undefined;
    list(): LightDescriptor[];
    listBakeLights(): LightDescriptor[];
    remove(id: string, mode?: 'authoring' | 'runtime' | 'preview'): boolean;
    affectedPrimitives(id: string, scene: SceneRegistry): string[];
    setEnabled(enabled: boolean): void;
    isEnabled(): boolean;
    isDirectVisible(id: string): boolean;
    getBakeRevision(): number;
    getRevision(): number;
    diagnostics(): {
        revision: number;
        bakeRevision: number;
        lights: number;
        enabled: boolean;
        active: number;
    };
    reset(): void;
    dispose(): void;
}
//# sourceMappingURL=LightRegistry.d.ts.map