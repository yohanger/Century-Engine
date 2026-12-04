import { type HDRCube, type ReflectionCapture } from './Environment.js';
export interface RawCapture {
    readonly descriptor: ReflectionCapture;
    readonly cube: HDRCube;
}
export declare function sha256Text(text: string): Promise<string>;
export declare function encodeCaptures(fingerprint: string, captures: readonly RawCapture[]): Promise<string>;
export declare function decodeCaptures(text: string, fingerprint: string, descriptors: readonly ReflectionCapture[], resolution: number): Promise<RawCapture[]>;
//# sourceMappingURL=CaptureArchive.d.ts.map