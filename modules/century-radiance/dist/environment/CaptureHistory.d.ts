export interface CaptureEvent {
    readonly stage: string;
    readonly face: number | null;
    readonly errors: readonly number[];
    readonly framebufferStatus?: number;
    readonly object?: string;
}
export interface CaptureAttempt {
    readonly id: number;
    readonly capture: string;
    readonly generation: number;
    readonly status: 'PASS' | 'FAIL';
    readonly durationMs: number;
    readonly error: string | null;
    readonly events: readonly CaptureEvent[];
    readonly droppedEvents: number;
}
/** Retain bounded completed attempts independently of GPU resource lifetime. */
export declare class CaptureHistory {
    private readonly capacity;
    private readonly eventLimit;
    private attempts;
    private sequence;
    private failures;
    private lastFailure;
    constructor(capacity?: number, eventLimit?: number);
    run<T>(capture: string, generation: number, operation: (report: (event: CaptureEvent) => void) => T): T;
    latest(): CaptureAttempt | null;
    diagnostics(): {
        total: number;
        failures: number;
        lastFailure: CaptureAttempt | null;
        attempts: CaptureAttempt[];
    };
}
//# sourceMappingURL=CaptureHistory.d.ts.map