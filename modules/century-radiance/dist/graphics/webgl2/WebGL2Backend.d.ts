import type { BackendDiagnostics } from '../../api/RadianceDiagnostics.js';
import type { WebGL2Capabilities } from '../../core/RadianceCapabilities.js';
import type { RadianceBackend } from '../RadianceBackend.js';
export declare class WebGL2Backend implements RadianceBackend {
    private readonly gl;
    readonly name = "webgl2";
    private readonly resources;
    private capabilities;
    private disposed;
    constructor(gl: WebGL2RenderingContext);
    initialize(): WebGL2Capabilities;
    reset(): void;
    contextLost(): void;
    dispose(): void;
    getDiagnostics(): BackendDiagnostics;
    getContextEventTarget(): EventTarget | null;
}
//# sourceMappingURL=WebGL2Backend.d.ts.map