import type { WorkerCommand } from './RadianceWorkerProtocol.js';
export interface ProcessingContext {
    readonly signal: AbortSignal;
    readonly progress: (fraction: number) => void;
}
export declare function processCommand(command: WorkerCommand, context: ProcessingContext): Promise<{
    buffer: ArrayBuffer;
    checksum: number;
    bytes: number;
}>;
//# sourceMappingURL=RadianceWorkerProcessor.d.ts.map