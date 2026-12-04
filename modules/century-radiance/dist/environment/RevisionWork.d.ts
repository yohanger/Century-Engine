export type RevisionToken = number | string | boolean | null;
/** Consumer-owned revision snapshot; work only runs when an input revision changes. */
export declare class RevisionWork {
    private readonly now;
    private previous;
    private frames;
    private updates;
    private skips;
    private stages;
    constructor(now?: () => number);
    measure<T>(stage: string, fn: () => T): T;
    run(read: () => readonly RevisionToken[], work: () => void): boolean;
    invalidate(): void;
    diagnostics(): {
        frames: number;
        updates: number;
        skips: number;
        stages: {
            [k: string]: {
                meanMs: number;
                calls: number;
                totalMs: number;
                maxMs: number;
                lastMs: number;
            };
        };
    };
}
//# sourceMappingURL=RevisionWork.d.ts.map