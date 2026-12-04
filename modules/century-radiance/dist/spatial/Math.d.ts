export type Vec3 = readonly [
    number,
    number,
    number
];
export type Bounds = readonly [
    number,
    number,
    number,
    number,
    number,
    number
];
export type Matrix = readonly number[];
export declare function invalid(message: string): never;
export declare function finite(v: readonly number[]): boolean;
export declare function emptyBounds(): Bounds;
export declare function union(a: Bounds, b: Bounds): Bounds;
export declare function pointBounds(p: Vec3): Bounds;
export declare function overlaps(a: Bounds, b: Bounds): boolean;
export declare function validBounds(b: Bounds): void;
export declare function transform(m: Matrix, p: Vec3, w?: number): Vec3;
export declare function inverse(m: Matrix): Matrix;
export declare function transformBounds(m: Matrix, b: Bounds): Bounds;
export declare function rayBox(b: Bounds, o: Vec3, d: Vec3, limit: number): number;
export declare function sub(a: Vec3, b: Vec3): Vec3;
export declare function cross(a: Vec3, b: Vec3): Vec3;
export declare function dot(a: Vec3, b: Vec3): number;
export declare function rayTriangle(o: Vec3, d: Vec3, a: Vec3, b: Vec3, c: Vec3, limit: number): number;
//# sourceMappingURL=Math.d.ts.map