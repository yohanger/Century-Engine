import { type VolumeRequest, type VolumeResult } from '../indirect/Volume.js';
import { type BakeRequest, type BakeResult } from './Types.js';
export interface BakeCheckpoint {
    readonly signal: AbortSignal;
    readonly progress: (fraction: number) => void;
    readonly yieldControl?: () => Promise<void>;
}
export declare function computeBake(request: BakeRequest, context: BakeCheckpoint): Promise<BakeResult>;
export declare function computeVolume(request: VolumeRequest, context: BakeCheckpoint): Promise<VolumeResult>;
//# sourceMappingURL=Transport.d.ts.map