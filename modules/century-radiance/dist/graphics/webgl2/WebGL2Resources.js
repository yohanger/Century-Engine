import { RadianceError } from '../../core/RadianceError.js';
export class WebGL2Resources {
    gl;
    colorTarget = null;
    hdrTarget = null;
    lost = false;
    allocations = 0;
    releases = 0;
    framebufferChecks = 0;
    framebufferFailures = 0;
    constructor(gl) {
        this.gl = gl;
    }
    initialize() {
        const previousRead = this.gl.getParameter(this.gl.READ_FRAMEBUFFER_BINDING);
        const previousDraw = this.gl.getParameter(this.gl.DRAW_FRAMEBUFFER_BINDING);
        const previousUnpack = this.gl.getParameter(this.gl.PIXEL_UNPACK_BUFFER_BINDING);
        const previousActiveTexture = this.gl.getParameter(this.gl.ACTIVE_TEXTURE);
        this.gl.activeTexture(this.gl.TEXTURE0);
        const previousTexture = this.gl.getParameter(this.gl.TEXTURE_BINDING_2D);
        let colorTarget = null;
        let hdrTarget = null;
        try {
            this.gl.bindBuffer(this.gl.PIXEL_UNPACK_BUFFER, null);
            colorTarget = this.createTarget(this.gl.RGBA8, this.gl.RGBA, this.gl.UNSIGNED_BYTE);
            const colorBufferFloat = this.gl.getExtension('EXT_color_buffer_float') !== null;
            if (colorBufferFloat) {
                try {
                    hdrTarget = this.createTarget(this.gl.RGBA16F, this.gl.RGBA, this.gl.HALF_FLOAT);
                }
                catch {
                    hdrTarget = null;
                }
            }
            this.colorTarget = colorTarget;
            this.hdrTarget = hdrTarget;
            this.lost = false;
            return { colorBufferFloat, hdr: hdrTarget ? 'RGBA16F' : null };
        }
        catch (error) {
            this.deleteTarget(colorTarget);
            this.deleteTarget(hdrTarget);
            throw error instanceof RadianceError
                ? error
                : new RadianceError('BACKEND_INITIALIZATION_FAILED', 'WebGL2 diagnostic resource initialization failed', error);
        }
        finally {
            this.gl.bindTexture(this.gl.TEXTURE_2D, previousTexture);
            this.gl.activeTexture(previousActiveTexture);
            this.gl.bindBuffer(this.gl.PIXEL_UNPACK_BUFFER, previousUnpack);
            this.gl.bindFramebuffer(this.gl.READ_FRAMEBUFFER, previousRead);
            this.gl.bindFramebuffer(this.gl.DRAW_FRAMEBUFFER, previousDraw);
        }
    }
    reset() {
        this.releaseTargets();
    }
    contextLost() {
        this.colorTarget = null;
        this.hdrTarget = null;
        this.lost = true;
    }
    dispose() {
        this.releaseTargets();
    }
    getState() {
        return Object.freeze({
            contextLost: this.lost,
            allocations: this.allocations,
            releases: this.releases,
            liveResources: (this.colorTarget ? 2 : 0) + (this.hdrTarget ? 2 : 0),
            framebufferChecks: this.framebufferChecks,
            framebufferFailures: this.framebufferFailures,
        });
    }
    createTarget(internalFormat, format, type) {
        const texture = this.gl.createTexture();
        const framebuffer = this.gl.createFramebuffer();
        if (!texture || !framebuffer) {
            if (texture)
                this.gl.deleteTexture(texture);
            if (framebuffer)
                this.gl.deleteFramebuffer(framebuffer);
            throw new RadianceError('BACKEND_INITIALIZATION_FAILED', 'WebGL2 could not allocate diagnostic resources');
        }
        this.allocations += 2;
        try {
            this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.NEAREST);
            this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.NEAREST);
            this.gl.texImage2D(this.gl.TEXTURE_2D, 0, internalFormat, 1, 1, 0, format, type, null);
            this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, framebuffer);
            this.gl.framebufferTexture2D(this.gl.FRAMEBUFFER, this.gl.COLOR_ATTACHMENT0, this.gl.TEXTURE_2D, texture, 0);
            this.framebufferChecks += 1;
            if (this.gl.checkFramebufferStatus(this.gl.FRAMEBUFFER) !== this.gl.FRAMEBUFFER_COMPLETE) {
                this.framebufferFailures += 1;
                throw new RadianceError('BACKEND_INITIALIZATION_FAILED', 'WebGL2 diagnostic framebuffer is incomplete');
            }
            return { texture, framebuffer };
        }
        catch (error) {
            this.deleteTarget({ texture, framebuffer });
            throw error;
        }
    }
    releaseTargets() {
        if (this.lost || this.gl.isContextLost()) {
            this.colorTarget = null;
            this.hdrTarget = null;
            return;
        }
        this.deleteTarget(this.colorTarget);
        this.deleteTarget(this.hdrTarget);
        this.colorTarget = null;
        this.hdrTarget = null;
    }
    deleteTarget(target) {
        if (!target)
            return;
        this.gl.deleteFramebuffer(target.framebuffer);
        this.gl.deleteTexture(target.texture);
        this.releases += 2;
    }
}
//# sourceMappingURL=WebGL2Resources.js.map