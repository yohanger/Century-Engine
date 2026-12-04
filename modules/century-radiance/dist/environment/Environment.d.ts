import { type Bounds, type Vec3 } from '../spatial/Math.js';
export interface HDRCube {
    readonly size: number;
    readonly rgb: readonly number[];
}
export interface SkyLight {
    readonly enabled: boolean;
    readonly intensity: number;
    readonly cube: HDRCube;
    readonly mobility?: 'Static' | 'Stationary' | 'Movable';
    readonly source?: 'CapturedScene' | 'SpecifiedCubemap';
    readonly lowerHemisphereBlack?: boolean;
}
export type ReflectionCapture = {
    readonly id: string;
    readonly center: Vec3;
    readonly priority: number;
    readonly blend: number;
} & ({
    readonly shape: 'Sphere';
    readonly radius: number;
} | {
    readonly shape: 'Box';
    readonly halfExtent: Vec3;
    readonly rotation?: Vec3;
});
export interface CaptureWeight {
    readonly id: string;
    readonly weight: number;
}
export declare function validateCube(c: HDRCube): HDRCube;
export declare function validateSky(s: SkyLight): SkyLight;
export declare function cubeDirection(face: number, u: number, v: number): Vec3;
export declare function sampleCube(c: HDRCube, d: Vec3): Vec3;
export declare function sampleSky(s: SkyLight | null | undefined, d: Vec3): Vec3;
export declare function validateCapture(c: ReflectionCapture): ReflectionCapture;
/** XYZ Euler angles in radians, applied X then Y then Z. Column vectors are local axes in world coordinates. */
export declare function captureAxes(c: ReflectionCapture): readonly [Vec3, Vec3, Vec3];
/** Rotate a linear HDR source in world space using inverse direction sampling. */
export declare function rotateCube(cube: HDRCube, rotation: Vec3): HDRCube;
export declare function captureBounds(c: ReflectionCapture): Bounds;
export declare function reflectionCandidates(captures: readonly ReflectionCapture[], bounds: Bounds, limit?: number): ReflectionCapture[];
export declare function captureInfluence(c: ReflectionCapture, p: Vec3): number;
export declare function reflectionWeights(captures: readonly ReflectionCapture[], p: Vec3, limit?: number, visible?: (capture: ReflectionCapture) => boolean): {
    captures: CaptureWeight[];
    sky: number;
};
export declare function parallaxDirection(c: ReflectionCapture, p: Vec3, d: Vec3): Vec3;
export declare class ReflectionRegistry {
    private entries;
    private revision;
    private disposed;
    private usable;
    set(input: ReflectionCapture): void;
    remove(id: string): void;
    list(): ReflectionCapture[];
    select(p: Vec3, limit?: number): {
        captures: CaptureWeight[];
        sky: number;
    };
    diagnostics(): {
        revision: number;
        captures: number;
    };
    reset(): void;
    dispose(): void;
}
export declare function equirectangularCube(width: number, height: number, rgba: ArrayLike<number>, topDown: boolean, size?: number): HDRCube;
//# sourceMappingURL=Environment.d.ts.map