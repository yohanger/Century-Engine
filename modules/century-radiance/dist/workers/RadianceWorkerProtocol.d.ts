import type { VolumeRequest } from '../indirect/Volume.js';
import type { BakeRequest } from '../lightmass/Types.js';
export interface TransferDiagnosticCommand {
    readonly kind: 'transfer-diagnostic';
    readonly buffer: ArrayBuffer;
    readonly chunkBytes: number;
    readonly delayMs: number;
}
export interface BuildGeometryCommand {
    readonly kind: 'build-geometry';
    readonly buffer: ArrayBuffer;
}
export interface BakeLightingCommand {
    readonly kind: 'bake-lighting';
    readonly request: BakeRequest;
}
export type WorkerCommand = TransferDiagnosticCommand | BuildGeometryCommand | BakeLightingCommand | {
    readonly kind: 'bake-volume';
    readonly request: VolumeRequest;
};
export type WorkerRequest = {
    readonly kind: 'request';
    readonly requestId: number;
    readonly command: WorkerCommand;
};
export type WorkerCancel = {
    readonly kind: 'cancel';
    readonly requestId: number;
};
export type WorkerDispose = {
    readonly kind: 'dispose';
};
export type WorkerInput = WorkerRequest | WorkerCancel | WorkerDispose;
export type WorkerProgress = {
    readonly kind: 'progress';
    readonly requestId: number;
    readonly fraction: number;
};
export type WorkerSuccess = {
    readonly kind: 'success';
    readonly requestId: number;
    readonly result: {
        readonly buffer: ArrayBuffer;
        readonly checksum: number;
        readonly bytes: number;
    };
};
export type WorkerFailure = {
    readonly kind: 'failure';
    readonly requestId: number;
    readonly error: {
        readonly code: 'WORKER_CANCELLED' | 'WORKER_FAILED';
        readonly message: string;
    };
};
export type WorkerOutput = WorkerProgress | WorkerSuccess | WorkerFailure;
//# sourceMappingURL=RadianceWorkerProtocol.d.ts.map