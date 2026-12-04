import type { SceneRegistry } from '../scene/SceneRegistry.js';
import type { BakeTarget, SurfaceSample } from '../lightmass/Types.js';
export type UV = readonly [number, number];
export type TriangleUV = readonly [UV, UV, UV];
export interface LightmapSettings {
    readonly texelsPerEdge: number;
    readonly maxAtlasSize: number;
    readonly maxTexels: number;
}
export interface Chart {
    readonly primitiveId: string;
    readonly triangle: number;
    readonly x: number;
    readonly y: number;
    readonly size: number;
    readonly uv: TriangleUV;
    readonly supplied: boolean;
}
export interface AtlasLayout {
    readonly width: number;
    readonly height: number;
    readonly charts: readonly Chart[];
}
export interface AtlasPlan {
    readonly layout: AtlasLayout;
    readonly targets: readonly BakeTarget[];
    readonly pixels: readonly number[];
    readonly owners: readonly number[];
}
export declare const defaultLightmapSettings: LightmapSettings;
export declare function planAtlas(scene: SceneRegistry, settings?: LightmapSettings, sourceUV?: Readonly<Record<string, readonly TriangleUV[]>>): AtlasPlan;
export declare function assembleAtlas(plan: AtlasPlan, samples: readonly SurfaceSample[]): {
    direct: number[];
    indirect: number[];
};
//# sourceMappingURL=Atlas.d.ts.map