export declare const bakePresets: Readonly<{
    Preview: Readonly<{
        rays: 16;
        bounces: 1;
    }>;
    Medium: Readonly<{
        rays: 64;
        bounces: 2;
    }>;
    High: Readonly<{
        rays: 128;
        bounces: 3;
    }>;
    Production: Readonly<{
        rays: 256;
        bounces: 4;
    }>;
}>;
export declare const bakeWorkLimits: Readonly<{
    samplesPerBatch: 8192;
    resultBytes: number;
    snapshotBytes: number;
    resultSamples: number;
    raysPerSample: 256;
    bounces: 8;
    maxRays: 2000000;
    maxLightTests: 8000000;
}>;
export type LightingField = 'texelsPerEdge' | 'maxAtlasSize' | 'maxTexels' | 'probeSpacing' | 'maxProbes' | 'volumeBytes';
export declare const lightingRequestLimits: Readonly<{
    texelsPerEdge: readonly [2, 64, 5];
    maxAtlasSize: readonly [8, 2048, 512];
    maxTexels: readonly [1, 1048576, 262144];
    probeSpacing: readonly [0.05, number, 1];
    maxProbes: readonly [8, 8192, 8192];
    volumeBytes: readonly [1, number, number];
}>;
export declare function isLightingRequestValue(key: LightingField, value: unknown): value is number;
/** La solicitud conserva sus valores explícitos: un valor inválido no debe degradar silenciosamente la calidad. */
export declare function lightingRequest(value?: Partial<Record<LightingField, unknown>> | null | undefined): Record<LightingField, number>;
//# sourceMappingURL=WorkPolicy.d.ts.map