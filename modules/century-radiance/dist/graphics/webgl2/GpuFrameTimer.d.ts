/** Nonblocking, bounded whole-render GPU timings. The consumer must own the elapsed query target. */
export declare class GpuFrameTimer {
    private readonly gl;
    private readonly pendingLimit;
    private extension;
    private active;
    private pending;
    private dropped;
    private disjoint;
    constructor(gl: WebGL2RenderingContext, pendingLimit?: number);
    begin(label: string): boolean;
    end(): void;
    poll(): {
        label: string;
        ms: number;
    }[];
    reset(): void;
    diagnostics(): {
        supported: boolean;
        pending: number;
        dropped: number;
        disjoint: number;
    };
}
//# sourceMappingURL=GpuFrameTimer.d.ts.map