import { type Bounds, type Vec3 } from './Math.js';
export interface BvhNode {
    bounds: Bounds;
    parent: number;
    left: number;
    right: number;
    items: number[];
}
export interface BvhData {
    nodes: BvhNode[];
}
export declare class Bvh {
    private readonly leaves;
    readonly nodes: BvhNode[];
    constructor(data: BvhData);
    static build(bounds: readonly Bounds[], leafSize?: number): Bvh;
    static buildSteps(bounds: readonly Bounds[], leafSize?: number): Generator<number, Bvh, void>;
    refit(item: number, getBounds: (id: number) => Bounds): number;
    query(bounds: Bounds, visit: (id: number) => void): void;
    ray(o: Vec3, d: Vec3, limit: () => number, visit: (id: number) => void): void;
}
//# sourceMappingURL=Bvh.d.ts.map