import assert from 'node:assert/strict';
import test from 'node:test';
import { WebGL2Backend } from '../dist/index.js';

function createFakeGl() {
  let id = 0;
  let activeTexture = 0x84c0;
  let readFramebuffer = null;
  let drawFramebuffer = null;
  let unpack = null;
  const textures = new Map();
  const deletedTextures = [];
  const deletedFramebuffers = [];
  const gl = {
    canvas: new EventTarget(),
    FRAMEBUFFER_BINDING: 0x8ca6,
    DRAW_FRAMEBUFFER_BINDING: 0x8ca6,
    READ_FRAMEBUFFER_BINDING: 0x8caa,
    READ_FRAMEBUFFER: 0x8ca8,
    DRAW_FRAMEBUFFER: 0x8ca9,
    PIXEL_UNPACK_BUFFER: 0x88ec,
    PIXEL_UNPACK_BUFFER_BINDING: 0x88ef,
    ACTIVE_TEXTURE: 0x84e0,
    TEXTURE_BINDING_2D: 0x8069,
    FRAMEBUFFER: 0x8d40,
    TEXTURE_2D: 0x0de1,
    TEXTURE0: 0x84c0,
    RGBA8: 0x8058,
    RGBA16F: 0x881a,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    HALF_FLOAT: 0x140b,
    NEAREST: 0x2600,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    COLOR_ATTACHMENT0: 0x8ce0,
    FRAMEBUFFER_COMPLETE: 0x8cd5,
    RENDERER: 0x1f01,
    VENDOR: 0x1f00,
    VERSION: 0x1f02,
    SHADING_LANGUAGE_VERSION: 0x8b8c,
    MAX_TEXTURE_SIZE: 0x0d33,
    MAX_CUBE_MAP_TEXTURE_SIZE: 0x851c,
    MAX_DRAW_BUFFERS: 0x8824,
    MAX_COLOR_ATTACHMENTS: 0x8cdf,
    MAX_COMBINED_TEXTURE_IMAGE_UNITS: 0x8b4d,
    isContextLost: () => false,
    getExtension: (name) => name === 'EXT_color_buffer_float' ? {} : null,
    getParameter(parameter) {
      if (parameter === this.DRAW_FRAMEBUFFER_BINDING) return drawFramebuffer;
      if (parameter === this.READ_FRAMEBUFFER_BINDING) return readFramebuffer;
      if (parameter === this.PIXEL_UNPACK_BUFFER_BINDING) return unpack;
      if (parameter === this.ACTIVE_TEXTURE) return activeTexture;
      if (parameter === this.TEXTURE_BINDING_2D) return textures.get(activeTexture) ?? null;
      if ([this.MAX_TEXTURE_SIZE, this.MAX_CUBE_MAP_TEXTURE_SIZE].includes(parameter)) return 4096;
      if ([this.MAX_DRAW_BUFFERS, this.MAX_COLOR_ATTACHMENTS].includes(parameter)) return 4;
      if (parameter === this.MAX_COMBINED_TEXTURE_IMAGE_UNITS) return 16;
      return 'fake';
    },
    activeTexture(value) { activeTexture = value; },
    bindTexture(_target, value) { textures.set(activeTexture, value); },
    bindBuffer(_target, value) { unpack = value; },
    bindFramebuffer(target, value) {
      if (target === this.FRAMEBUFFER || target === this.READ_FRAMEBUFFER) readFramebuffer = value;
      if (target === this.FRAMEBUFFER || target === this.DRAW_FRAMEBUFFER) drawFramebuffer = value;
    },
    createTexture: () => ({ kind: 'texture', id: ++id }),
    createFramebuffer: () => ({ kind: 'framebuffer', id: ++id }),
    deleteTexture: (value) => deletedTextures.push(value),
    deleteFramebuffer: (value) => deletedFramebuffers.push(value),
    texParameteri() {},
    texImage2D() { assert.equal(unpack, null); },
    framebufferTexture2D() {},
    checkFramebufferStatus: () => 0x8cd5,
  };
  return { gl, deletedTextures, deletedFramebuffers };
}

test('WebGL2 backend allocates, reports, resets, and releases owned resources', () => {
  const { gl, deletedTextures, deletedFramebuffers } = createFakeGl();
  const backend = new WebGL2Backend(gl);
  const caps = backend.initialize();
  assert.equal(caps.webgl2, true);
  assert.equal(caps.diagnosticHdrFormat, 'RGBA16F');
  assert.equal(backend.getDiagnostics().liveResources, 4);
  assert.equal(backend.getDiagnostics().framebufferChecks, 2);

  backend.reset();
  assert.equal(backend.getDiagnostics().liveResources, 0);
  assert.equal(deletedTextures.length, 2);
  assert.equal(deletedFramebuffers.length, 2);

  backend.initialize();
  backend.dispose();
  backend.dispose();
  assert.equal(backend.getDiagnostics().disposed, true);
  assert.equal(backend.getDiagnostics().liveResources, 0);
});

for (const failed of [false, true]) {
  test(`consumer bindings survive ${failed ? 'failed' : 'successful'} initialization`, () => {
    const { gl, deletedTextures, deletedFramebuffers } = createFakeGl();
    const read = {}, draw = {}, texture0 = {}, texture1 = {}, unpack = {};
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, read);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, draw);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, unpack);
    gl.bindTexture(gl.TEXTURE_2D, texture0);
    gl.activeTexture(gl.TEXTURE0 + 1);
    gl.bindTexture(gl.TEXTURE_2D, texture1);
    if (failed) gl.checkFramebufferStatus = () => 0;
    const backend = new WebGL2Backend(gl);
    if (failed) assert.throws(() => backend.initialize(), /incomplete/);
    else backend.initialize();
    assert.equal(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), read);
    assert.equal(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), draw);
    assert.equal(gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING), unpack);
    assert.equal(gl.getParameter(gl.ACTIVE_TEXTURE), gl.TEXTURE0 + 1);
    assert.equal(gl.getParameter(gl.TEXTURE_BINDING_2D), texture1);
    gl.activeTexture(gl.TEXTURE0);
    assert.equal(gl.getParameter(gl.TEXTURE_BINDING_2D), texture0);
    backend.dispose();
    for (const resource of [read, draw]) assert(!deletedFramebuffers.includes(resource));
    for (const resource of [texture0, texture1]) assert(!deletedTextures.includes(resource));
    assert.equal(backend.getDiagnostics().liveResources, 0);
  });
}

test('exception during target allocation releases owned objects', () => {
  const { gl, deletedTextures, deletedFramebuffers } = createFakeGl();
  gl.texImage2D = () => { throw new Error('allocation failure'); };
  const backend = new WebGL2Backend(gl);
  assert.throws(() => backend.initialize(), /initialization failed/);
  assert.equal(deletedTextures.length, 1);
  assert.equal(deletedFramebuffers.length, 1);
  assert.equal(backend.getDiagnostics().liveResources, 0);
});
