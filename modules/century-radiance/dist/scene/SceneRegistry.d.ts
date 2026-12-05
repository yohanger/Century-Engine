import type { TransferDiagnosticOptions, TransferDiagnosticResult } from '../api/RadianceOptions.js';
import { type GeometryDescriptor, type GeometryData } from '../spatial/Geometry.js';
import { type Bounds, type Matrix, type Vec3 } from '../spatial/Math.js';
export type Mobility = 'Static' | 'Stationary' | 'Movable';
import { type MaterialDescriptor, type OpticalSample } from './OpticalMaterial.js';
export type { MaterialDescriptor } from './OpticalMaterial.js';
export interface PrimitiveDescriptor {
    readonly id: string;
    readonly geometryId: string;
    readonly materialId: string;
    readonly materialRanges?: readonly {
        readonly start: number;
        readonly count: number;
        readonly materialId: string;
    }[];
    readonly transform: Matrix;
    readonly mobility: Mobility;
    readonly receiveIndirect?: boolean;
    readonly castShadow?: boolean;
    readonly receiveShadow?: boolean;
    /** Límites locales de una pose dinámica, exclusivamente para receptores y selección espacial. */
    readonly deformedBounds?: Bounds;
}
export interface StaticSceneSnapshot {
    readonly revision: number;
    readonly geometries: readonly ({
        id: string;
        geometry: ArrayBuffer;
        tree: ArrayBuffer;
    } & Pick<GeometryData, 'uvs' | 'colors' | 'normals' | 'tangents'>)[];
    readonly materials: readonly {
        id: string;
        descriptor: MaterialDescriptor;
    }[];
    readonly primitives: readonly PrimitiveDescriptor[];
}
export interface WorldTriangle {
    readonly a: Vec3;
    readonly b: Vec3;
    readonly c: Vec3;
    readonly normal: Vec3;
    readonly area: number;
}
export interface RayHit {
    readonly primitiveId: string;
    readonly geometryId: string;
    readonly materialId: string;
    readonly triangle: number;
    readonly distance: number;
    readonly point: Vec3;
}
export interface SpatialRegion {
    readonly key: string;
    readonly bounds: Bounds;
    readonly primitives: readonly string[];
    readonly microchunks: readonly SpatialRegion[];
}
export interface SpatialDebug {
    readonly primitives: readonly {
        id: string;
        mobility: Mobility;
        bounds: Bounds;
    }[];
    readonly blas: readonly Bounds[];
    readonly tlas: readonly Bounds[];
    readonly regions: readonly SpatialRegion[];
}
export type SpatialBuildOptions = Pick<TransferDiagnosticOptions, 'signal' | 'timeoutMs' | 'onProgress'>;
type BuildWorker = (buffer: ArrayBuffer, options: SpatialBuildOptions) => Promise<TransferDiagnosticResult>;
export declare class SceneRegistry {
    private readonly workerBuild?;
    private readonly regionSize;
    private readonly maxRegions;
    private readonly geometries;
    private readonly materials;
    private readonly primitives;
    private readonly materialUsers;
    private readonly pending;
    private readonly regions;
    private readonly slots;
    private ids;
    private tlas;
    private dirty;
    private disposed;
    private revision;
    private readonly primitiveHistory;
    private spatialRevision;
    private readonly spatialHistory;
    private staticRevision;
    private blasBuilds;
    private tlasBuilds;
    private refits;
    private refitNodes;
    private rays;
    private volumeQueries;
    private buildMs;
    private blasBuildMs;
    private tlasBuildMs;
    private workerBuilds;
    private refitMs;
    private queryMs;
    private discardedBuilds;
    constructor(workerBuild?: BuildWorker | undefined, regionSize?: number, maxRegions?: number);
    private usable;
    private changed;
    private recordSpatialChange;
    getRefitMs(): number;
    getRevision(): number;
    primitiveChangesSince(revision: number): {
        revision: number;
        ids: string[] | null;
        transformsOnly: boolean;
    };
    getSpatialRevision(): number;
    spatialChangesSince(revision: number): {
        revision: number;
        bounds: Bounds[] | null;
    };
    getPrimitiveBounds(id: string): Bounds | undefined;
    private staticUser;
    private geometry;
    private primitive;
    private cancel;
    setGeometry(id: string, input: GeometryDescriptor): void;
    setGeometryAsync(id: string, input: GeometryDescriptor, options?: SpatialBuildOptions): Promise<void>;
    updateGeometryOpticalAttributes(id: string, input: Pick<GeometryDescriptor, 'uvs' | 'colors' | 'normals' | 'tangents'>): void;
    private publish;
    getStaticRevision(): number;
    createStaticSnapshot(maxBytes?: number, maxTriangles?: number): StaticSceneSnapshot;
    static fromStaticSnapshot(snapshot: StaticSceneSnapshot): SceneRegistry;
    getTriangleCount(id: string): number;
    getWorldTriangle(id: string, triangle: number): WorldTriangle;
    getGeometry(id: string): GeometryData | undefined;
    getPrimitive(id: string): PrimitiveDescriptor | undefined;
    listPrimitiveIds(): string[];
    removeGeometry(id: string): boolean;
    setMaterial(id: string, descriptor: MaterialDescriptor): void;
    sampleMaterial(id: string, triangle: number, barycentric: Vec3): OpticalSample;
    sampleMaterialAtPoint(id: string, triangle: number, point: Vec3): OpticalSample;
    private worldOpticalSample;
    getMaterial(id: string): MaterialDescriptor | undefined;
    removeMaterial(id: string): boolean;
    setPrimitive(d: PrimitiveDescriptor): void;
    updateTransform(id: string, matrix: Matrix): void;
    updateReceiverPose(id: string, matrix: Matrix, bounds: Bounds): void;
    private unlink;
    removePrimitive(id: string): boolean;
    private ensureTree;
    private refit;
    queryBounds(bounds: Bounds): string[];
    raycast(origin: Vec3, direction: Vec3, maxDistance?: number, shadowOnly?: boolean): RayHit | null;
    queryRegion(point: Vec3, subdivide?: boolean): SpatialRegion;
    debug(maxNodes?: number): SpatialDebug;
    diagnostics(): {
        revision: number;
        spatialRevision: number;
        staticRevision: number;
        geometries: number;
        materials: number;
        primitives: number;
        uniqueTriangles: number;
        instanceTriangles: number;
        blasNodes: number;
        tlasNodes: number;
        blasBuilds: number;
        tlasBuilds: number;
        refits: number;
        refitNodes: number;
        regions: number;
        microchunks: number;
        rays: number;
        volumeQueries: number;
        buildMs: number;
        blasBuildMs: number;
        tlasBuildMs: number;
        workerBuilds: number;
        refitMs: number;
        queryMs: number;
        pendingBuilds: number;
        discardedBuilds: number;
    };
    reset(): void;
    dispose(): void;
}
//# sourceMappingURL=SceneRegistry.d.ts.map