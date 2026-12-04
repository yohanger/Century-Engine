import type { WorkerInput, WorkerOutput } from './RadianceWorkerProtocol.js';
export interface WorkerHostPort {
    postMessage(message: WorkerOutput, transfer?: readonly Transferable[]): void;
    close(): void;
}
export declare class RadianceWorkerHost {
    private readonly port;
    private readonly active;
    private disposed;
    constructor(port: WorkerHostPort);
    receive(message: WorkerInput): void;
    dispose(): void;
}
//# sourceMappingURL=RadianceWorkerHost.d.ts.map