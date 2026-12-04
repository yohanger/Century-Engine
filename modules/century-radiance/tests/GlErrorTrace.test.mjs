import test from 'node:test';
import assert from 'node:assert/strict';
import { GlErrorTrace } from './browser/GlErrorTrace.mjs';
function fixture() {
  const errors = [];
  const gl = { NO_ERROR: 0, CONTEXT_LOST_WEBGL: 0x9242, lost: false, isContextLost() { return this.lost; }, getError() { return errors.shift() ?? 0; } };
  return { gl, errors, trace: new GlErrorTrace(gl) };
}
test('GL trace attributes unexpected numeric errors to their boundary and retains failures after a clean sample', () => {
  const { errors, trace } = fixture();
  assert.equal(trace.pass, false);
  errors.push(0x502, 0x501);
  const sample = trace.sample('render');
  assert.deepEqual(sample.errors.map(e => [e.code, e.hex, e.expected]), [[0x502, '0x502', false], [0x501, '0x501', false]]);
  assert.equal(sample.stage, 'render');
  trace.sample('readback');
  assert.equal(trace.pass, false);
});
test('GL trace distinguishes explicitly observed context loss from unexpected errors', () => {
  const { gl, errors, trace } = fixture();
  gl.lost = true; errors.push(gl.CONTEXT_LOST_WEBGL);
  assert.equal(trace.sample('loss', true).errors[0].expected, true);
  assert.equal(trace.pass, true);
  errors.push(0x502); trace.sample('loss', true);
  assert.equal(trace.pass, false);
});
test('GL trace never excuses a context loss code outside an observed loss boundary', () => {
  for (const [lost, allow] of [[true, false], [false, true]]) {
    const { gl, errors, trace } = fixture();
    gl.lost = lost; errors.push(gl.CONTEXT_LOST_WEBGL);
    assert.equal(trace.sample('restore', allow).errors[0].expected, false);
    assert.equal(trace.pass, false);
  }
});
test('GL trace marks an exhausted error sampling budget as incomplete', () => {
  const { gl, errors, trace } = fixture();
  gl.lost = true; errors.push(...Array(16).fill(gl.CONTEXT_LOST_WEBGL));
  const sample = trace.sample('loss', true);
  assert.equal(sample.complete, false);
  assert.equal(trace.pass, false);
});
test('GL trace fails if the actual context state differs from the expected state even with no queued error', () => {
  for (const [lost, expected] of [[true, false], [false, true]]) {
    const { gl, trace } = fixture();
    gl.lost = lost;
    trace.sample('boundary', expected);
    assert.equal(trace.pass, false);
  }
});
