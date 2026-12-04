import { SceneRegistry } from '../scene/SceneRegistry.js';
import { type ReflectionCapture } from './Environment.js';
import { type Vec3 } from '../spatial/Math.js';
export declare const reflectionDepthSize = 32;
export declare const reflectionDepthFar = 100;
export interface ReflectionDepth {
    readonly size: number;
    readonly distances: Float32Array;
}
/** Static visibility from capture origin. No queries are performed during consumption. */
export declare function buildReflectionDepths(scene: SceneRegistry, descriptors: readonly ReflectionCapture[]): Map<string, ReflectionDepth>;
export declare function captureDepthVisible(field: ReflectionDepth, offset: Vec3): boolean;
//# sourceMappingURL=ReflectionDepth.d.ts.map