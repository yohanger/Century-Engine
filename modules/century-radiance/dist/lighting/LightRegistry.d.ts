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
export declare function lightPolicy(d: LightDescriptor): LightPolicy;
export declare function lightShadowClip(d: LightDescriptor): {
    near: number;
    far: number;
};
export declare function influenceBounds(d: LightDescriptor): Bounds | null;
export declare function affectsBounds(d: LightDescriptor, b: Bounds): boolean;
export declare function sampleDirect(d: LightDescriptor, point: Vec3, normal: Vec3): Vec3;
export declare class LightRegistry {
    private readonly entries;
    private revision;
    private bakeRevision;
    private disposed;
    private enabled;
    private sky;
    private skyRevision;
    hasSky(): boolean;
    getSkyRevision(): number;
    setSky(input: SkyLight | null): void;
    getBakedSky(): SkyLight | null;
    hasBakedSky(): boolean;
    getSky(): SkyLight | null;
    private usable;
    set(d: LightDescriptor, mode?: 'authoring' | 'runtime'): void;
    get(id: string): LightDescriptor | undefined;
    list(): LightDescriptor[];
    remove(id: string): boolean;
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