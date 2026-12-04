import { RadianceError } from '../../core/RadianceError.js';
import { detectWebGL2Capabilities } from './WebGL2Capabilities.js';
import { WebGL2Resources } from './WebGL2Resources.js';
export class WebGL2Backend {
    gl;
    name = 'webgl2';
    resources;
    capabilities = null;
    disposed = false;
    constructor(gl) {
        this.gl = gl;
        this.resources = new WebGL2Resources(gl);
    }
    initialize() {
        if (this.disposed)
            throw new RadianceError('INVALID_STATE', 'WebGL2 backend is disposed');
        if (this.gl.isContextLost()) {
            this.resources.contextLost();
            throw new RadianceError('CONTEXT_LOST', 'WebGL2 context is lost');
        }
        if (this.capabilities)
            return this.capabilities;
        const formats = this.resources.initialize();
        try {
            this.capabilities = detectWebGL2Capabilities(this.gl, formats);
            return this.capabilities;
        }
        catch (error) {
            this.resources.reset();
            throw error;
        }
    }
    reset() {
        if (this.disposed)
            throw new RadianceError('INVALID_STATE', 'WebGL2 backend is disposed');
        this.resources.reset();
        this.capabilities = null;
    }
    contextLost() {
        if (this.disposed)
            return;
        this.resources.contextLost();
        this.capabilities = null;
    }
    dispose() {
        if (this.disposed)
            return;
        this.resources.dispose();
        this.capabilities = null;
        this.disposed = true;
    }
    getDiagnostics() {
        const state = this.resources.getState();
        return Object.freeze({
            name: this.name,
            initialized: this.capabilities !== null,
            disposed: this.disposed,
            contextLost: state.contextLost,
            allocations: state.allocations,
            releases: state.releases,
            liveResources: state.liveResources,
            framebufferChecks: state.framebufferChecks,
            framebufferFailures: state.framebufferFailures,
        });
    }
    getContextEventTarget() {
        return this.gl.canvas instanceof EventTarget ? this.gl.canvas : null;
    }
}
//# sourceMappingURL=WebGL2Backend.js.map