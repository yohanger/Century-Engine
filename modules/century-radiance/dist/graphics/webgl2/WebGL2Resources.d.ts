export interface WebGL2ResourceState {
    readonly contextLost: boolean;
    readonly allocations: number;
    readonly releases: number;
    readonly liveResources: number;
    readonly framebufferChecks: number;
    readonly framebufferFailures: number;
}
export interface WebGL2DiagnosticFormats {
    readonly colorBufferFloat: boolean;
    readonly hdr: 'RGBA16F' | null;
}
export declare class WebGL2Resources {
    private readonly gl;
    private colorTarget;
    private hdrTarget;
    private lost;
    private allocations;
    private releases;
    private framebufferChecks;
    private framebufferFailures;
    constructor(gl: WebGL2RenderingContext);
    initialize(): WebGL2DiagnosticFormats;
    reset(): void;
    contextLost(): void;
    dispose(): void;
    getState(): WebGL2ResourceState;
    private createTarget;
    private releaseTargets;
    private deleteTarget;
}
//# sourceMappingURL=WebGL2Resources.d.ts.map