import type { VolumeRequest } from '../indirect/Volume.js';
import type { BakeRequest } from '../lightmass/Types.js';
import type { WorkerDiagnostics } from '../api/RadianceDiagnostics.js';
import type { TransferDiagnosticOptions, TransferDiagnosticResult, WorkerEndpoint } from '../api/RadianceOptions.js';
export interface BakeWorkerOptions extends TransferDiagnosticOptions {
    /** Time allowed without forward progress when no explicit deadline is set. */
    readonly idleTimeoutMs?: number;
}
export declare class RadianceWorkerClient {
    private readonly worker;
    private readonly pending;
    private nextRequestId;
    private disposed;
    private channelFailed;
    private started;
    private completed;
    private cancelled;
    private failed;
    private transferredBytes;
    private progressEvents;
    private readonly onMessage;
    private readonly onFailure;
    constructor(worker: WorkerEndpoint);
    runTransferDiagnostic(buffer: ArrayBuffer, options?: TransferDiagnosticOptions): Promise<TransferDiagnosticResult>;
    buildGeometry(buffer: ArrayBuffer, options?: TransferDiagnosticOptions): Promise<TransferDiagnosticResult>;
    bakeLighting(request: BakeRequest, options?: BakeWorkerOptions): Promise<TransferDiagnosticResult>;
    bakeVolume(request: VolumeRequest, options?: BakeWorkerOptions): Promise<TransferDiagnosticResult>;
    private runCommand;
    private startTimeout;
    getDiagnostics(): WorkerDiagnostics;
    dispose(): void;
    private failChannel;
    private detachListeners;
    private terminate;
    private releasePending;
}
//# sourceMappingURL=RadianceWorkerClient.d.ts.map