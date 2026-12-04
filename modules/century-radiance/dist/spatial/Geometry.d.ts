import { Bvh } from './Bvh.js';
import { type Vec3 } from './Math.js';
export interface GeometryDescriptor {
    readonly positions: ArrayLike<number>;
    readonly indices?: ArrayLike<number>;
    readonly uvs?: readonly (ArrayLike<number> | null)[];
    readonly colors?: ArrayLike<number>;
    readonly normals?: ArrayLike<number>;
    readonly tangents?: ArrayLike<number>;
}
export interface GeometryData {
    readonly positions: Float64Array;
    readonly indices: Uint32Array;
    readonly uvs?: readonly (Float32Array | null)[];
    readonly colors?: Float32Array;
    readonly normals?: Float32Array;
    readonly tangents?: Float32Array;
}
export declare function copyGeometry(input: GeometryDescriptor): GeometryData;
export declare function copyGeometryAttributes(input: Pick<GeometryDescriptor, 'uvs' | 'colors' | 'normals' | 'tangents'>, vertices: number): Pick<GeometryData, 'uvs' | 'colors' | 'normals' | 'tangents'>;
export declare function opticalGeometryBytes(g: Pick<GeometryData, 'uvs' | 'colors' | 'normals' | 'tangents'>): number;
export declare function triangleBarycentric(g: GeometryData, t: number, p: Vec3): Vec3;
export declare function vertex(g: GeometryData, triangle: number, corner: number): Vec3;
export declare function geometryTree(g: GeometryData): Bvh;
export declare function geometryTreeAsync(g: GeometryData, checkpoint: (progress: number) => Promise<void>): Promise<Bvh>;
export declare function packGeometry(g: GeometryData): ArrayBuffer;
export declare function unpackGeometry(buffer: ArrayBuffer): GeometryData;
export declare function encodeTree(tree: Bvh): ArrayBuffer;
export declare function decodeTree(buffer: ArrayBuffer, triangles: number): Bvh;
//# sourceMappingURL=Geometry.d.ts.map