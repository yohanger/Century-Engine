import type { SceneRegistry } from '../scene/SceneRegistry.js';
import { type Bounds } from '../spatial/Math.js';
import { type LightRegistry } from './LightRegistry.js';
export type ShadowProfileName = 'Compatibility' | 'Balanced' | 'Quality';
export interface ShadowBudget {
    readonly resolution: number;
    readonly maxLights: number;
    readonly maxFaces: number;
    readonly maxTexels: number;
}
export declare const shadowProfiles: Readonly<Record<ShadowProfileName, ShadowBudget>>;
export interface ShadowPlanEntry {
    readonly id: string;
    readonly resolution: number;
    readonly faces: number;
    readonly reservedTexels: number;
    readonly token: number;
    readonly needsUpdate: boolean;
    readonly affectedPrimitives: number;
}
export interface ShadowRasterReceiver {
    readonly primitiveId: string | null;
    readonly covered: boolean;
}
export declare class ShadowManager {
    private readonly lights;
    private readonly scene;
    private budget;
    private readonly states;
    private entries;
    private readonly indices;
    private maxTextureSize;
    private spatialRevision;
    private primitiveRevision;
    private fullMembershipQueries;
    private incrementalMembershipChecks;
    private lightRevision;
    private dirty;
    private rasterChanges;
    private token;
    private enabled;
    private submitted;
    private invalidations;
    private planBuilds;
    private denied;
    private planningMs;
    constructor(lights: LightRegistry, scene: SceneRegistry);
    setBudget(b: ShadowBudget): void;
    setMaxTextureSize(size: number): void;
    setEnabled(enabled: boolean): void;
    get submittedCount(): number;
    isEnabled(): boolean;
    configurationKey(): string;
    invalidate(): void;
    /** Los casters rasterizados pueden cambiar sin modificar el BLAS de transporte. */
    invalidateRaster(bounds?: readonly Bounds[]): void;
    /** Solo se descartan casters representados en el atlas cuando ningún receptor afectado necesita el mapa completo. */
    stationaryRasterExclusions(id: string, channelValid: boolean, receivers: readonly ShadowRasterReceiver[], casters: readonly string[]): readonly string[];
    capturePlan(): readonly ShadowPlanEntry[];
    private allocate;
    plan(): readonly ShadowPlanEntry[];
    private refresh;
    acknowledge(id: string, token: number): boolean;
    diagnostics(): {
        enabled: boolean;
        budget: {
            resolution: number;
            maxLights: number;
            maxFaces: number;
            maxTexels: number;
        };
        maxTextureSize: number;
        assigned: number;
        faces: number;
        reservedTexels: number;
        denied: string[];
        invalidations: number;
        submitted: number;
        planBuilds: number;
        planningMs: number;
        fullMembershipQueries: number;
        incrementalMembershipChecks: number;
        entries: readonly ShadowPlanEntry[];
    };
    reset(): void;
}
//# sourceMappingURL=ShadowManager.d.ts.map