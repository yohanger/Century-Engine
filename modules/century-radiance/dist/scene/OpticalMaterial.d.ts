import { type Vec3 } from '../spatial/Math.js';
import { type GeometryData } from '../spatial/Geometry.js';
export declare const opticalMapSlots: readonly ["albedo", "emission", "metalness", "roughness", "alpha", "normal"];
export type OpticalMapSlot = typeof opticalMapSlots[number];
type Wrap = 'clamp' | 'repeat' | 'mirror';
export interface OpticalTexture {
    readonly width: number;
    readonly height: number;
    readonly rgba: Uint8Array;
    readonly channel: number;
    readonly transform: readonly number[];
    readonly wrapS: Wrap;
    readonly wrapT: Wrap;
    readonly flipY: boolean;
    readonly srgb: boolean;
    readonly linear: boolean;
}
export interface MaterialDescriptor {
    readonly color: Vec3;
    readonly roughness: number;
    readonly metalness: number;
    readonly emissive?: Vec3;
    readonly opacity?: number;
    readonly maps?: Partial<Record<OpticalMapSlot, OpticalTexture>>;
    readonly vertexColors?: boolean;
    readonly alphaTest?: number;
    readonly roughnessMinimum?: number;
    readonly normalScale?: readonly [number, number];
    readonly normalSpace?: 'tangent' | 'object';
}
export interface OpticalSample {
    readonly color: Vec3;
    readonly emissive: Vec3;
    readonly roughness: number;
    readonly metalness: number;
    readonly opacity: number;
    readonly normal?: Vec3;
}
export declare function opticalMaterialBytes(m: MaterialDescriptor): number;
export declare function copyOpticalMaterial(m: MaterialDescriptor): MaterialDescriptor;
export declare function equalOpticalMaterial(a: MaterialDescriptor, b: MaterialDescriptor): boolean;
export declare function sampleOpticalMaterial(m: MaterialDescriptor, g: GeometryData, triangle: number, b: Vec3): OpticalSample;
export {};
//# sourceMappingURL=OpticalMaterial.d.ts.map