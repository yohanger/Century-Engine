export type RadianceErrorCode = 'INVALID_STATE' | 'CONTEXT_LOST' | 'BACKEND_INITIALIZATION_FAILED' | 'WORKER_UNAVAILABLE' | 'WORKER_CANCELLED' | 'WORKER_FAILED' | 'WORKER_DISPOSED' | 'INVALID_ARGUMENT';
export declare class RadianceError extends Error {
    readonly code: RadianceErrorCode;
    readonly cause?: unknown;
    constructor(code: RadianceErrorCode, message: string, cause?: unknown);
}
export declare function asRadianceError(error: unknown, fallback: RadianceErrorCode): RadianceError;
//# sourceMappingURL=RadianceError.d.ts.map