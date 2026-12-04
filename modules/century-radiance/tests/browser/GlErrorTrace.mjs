export class GlErrorTrace {
  constructor(gl) { this.gl = gl; this.records = []; }
  sample(stage, allowContextLoss = false) {
    const gl = this.gl;
    const contextLost = gl.isContextLost();
    const errors = [];
    let complete = false;
    for (let i = 0; i < 16; i++) {
      const code = gl.getError();
      if (code === gl.NO_ERROR) { complete = true; break; }
      errors.push({ code, hex: '0x' + code.toString(16), expected: allowContextLoss && contextLost && code === gl.CONTEXT_LOST_WEBGL });
    }
    const record = { stage, contextLost, lossExpected: allowContextLoss, complete, errors };
    this.records.push(record);
    return record;
  }
  get pass() { return this.records.length > 0 && this.records.every(r => r.complete && r.contextLost === r.lossExpected && r.errors.every(e => e.expected)); }
}
