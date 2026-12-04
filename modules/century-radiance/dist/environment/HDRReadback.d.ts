/** Decode an IEEE 754 binary16 bit pattern without a float framebuffer read. */
export declare function decodeHalf(bits: number): number;
/** Two RGBA8 texels carry the three half-floats and two validation bytes. */
export declare function decodeHDRFace(bytes: Uint8Array, size: number): number[];
export declare function validateCaptureBudget(count: number, max?: number): void;
//# sourceMappingURL=HDRReadback.d.ts.map