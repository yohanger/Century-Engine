import assert from 'node:assert/strict';
import test from 'node:test';
import { Worker } from 'node:worker_threads';
import { RadianceWorkerClient } from '../dist/index.js';

class NodeWorkerEndpoint extends EventTarget {
  constructor(url) {
    super();
    this.worker = new Worker(url);
    this.worker.on('message', (data) => {
      const event = new Event('message');
      Object.defineProperty(event, 'data', { value: data });
      this.dispatchEvent(event);
    });
    this.worker.on('error', (error) => {
      const event = new Event('error');
      Object.defineProperty(event, 'message', { value: error.message });
      this.dispatchEvent(event);
    });
    this.worker.on('messageerror', () => this.dispatchEvent(new Event('messageerror')));
  }

  postMessage(message, transfer = []) {
    this.worker.postMessage(message, transfer);
  }

  terminate() {
    void this.worker.terminate();
  }
}

const nodeWorkerUrl = new URL('../dist/workers/RadianceNodeWorker.js', import.meta.url);

test('worker transfers ownership and returns deterministic result', async () => {
  const client = new RadianceWorkerClient(new NodeWorkerEndpoint(nodeWorkerUrl));
  const buffer = new Uint8Array([1, 2, 3, 4, 5]).buffer;
  const progress = [];
  const promise = client.runTransferDiagnostic(buffer, { chunkBytes: 2, onProgress: (value) => progress.push(value) });
  assert.equal(buffer.byteLength, 0, 'input ownership must transfer immediately');
  const result = await promise;
  assert.deepEqual([...new Uint8Array(result.buffer)], [1, 2, 3, 4, 5]);
  assert.equal(result.bytes, 5);
  assert.equal(result.checksum, 3219469544);
  assert.equal(progress.at(-1), 1);
  assert.equal(client.getDiagnostics().completed, 1);
  assert.equal(client.getDiagnostics().transferredBytes, 5);
  client.dispose();
});

test('worker cancellation rejects and releases the request', async () => {
  const client = new RadianceWorkerClient(new NodeWorkerEndpoint(nodeWorkerUrl));
  const controller = new AbortController();
  const request = client.runTransferDiagnostic(new ArrayBuffer(8 * 1024 * 1024), {
    signal: controller.signal,
    chunkBytes: 64 * 1024,
    delayMs: 1,
  });
  setTimeout(() => controller.abort(), 10);
  await assert.rejects(request, (error) => error.code === 'WORKER_CANCELLED');
  assert.equal(client.getDiagnostics().cancelled, 1);
  assert.equal(client.getDiagnostics().inFlight, 0);
  client.dispose();
});

class SilentEndpoint extends EventTarget {
  terminated = 0;
  postMessage() {}
  terminate() { this.terminated++; }
}

test('channel error rejects all in-flight jobs and terminates once', async () => {
  const endpoint = new SilentEndpoint();
  const client = new RadianceWorkerClient(endpoint);
  const a = client.runTransferDiagnostic(new ArrayBuffer(2));
  const b = client.runTransferDiagnostic(new ArrayBuffer(2));
  endpoint.dispatchEvent(new Event('error'));
  await Promise.all([a, b].map(p => assert.rejects(p, { code: 'WORKER_FAILED' })));
  assert.equal(client.getDiagnostics().state, 'failed');
  assert.equal(client.getDiagnostics().inFlight, 0);
  assert.equal(client.getDiagnostics().failed, 2);
  await assert.rejects(client.runTransferDiagnostic(new ArrayBuffer(2)), { code: 'WORKER_FAILED' });
  client.dispose();
  assert.equal(endpoint.terminated, 1);
});

test('silent endpoint times out and invalid limits are rejected before transfer', async () => {
  const endpoint = new SilentEndpoint();
  const client = new RadianceWorkerClient(endpoint);
  for (const options of [{ chunkBytes: NaN }, { timeoutMs: 0 }, { delayMs: Infinity }]) {
    await assert.rejects(client.runTransferDiagnostic(new ArrayBuffer(2), options), { code: 'INVALID_ARGUMENT' });
  }
  await assert.rejects(client.runTransferDiagnostic(new ArrayBuffer(2), { timeoutMs: 15 }), { code: 'WORKER_FAILED' });
  assert.equal(endpoint.terminated, 1);
  assert.equal(client.getDiagnostics().inFlight, 0);
  client.dispose();
});

test('bakes stay active on forward progress while stalls and explicit deadlines time out', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const request = { scene: { geometries: [], materials: [] } };
  const send = (endpoint, message) => endpoint.dispatchEvent(new MessageEvent('message', {
    data: { requestId: 1, ...message },
  }));
  const endpoint = new SilentEndpoint();
  const client = new RadianceWorkerClient(endpoint);
  const bake = client.bakeVolume(request, { idleTimeoutMs: 100 });
  t.mock.timers.tick(70);
  send(endpoint, { kind: 'progress', fraction: 0.4 });
  t.mock.timers.tick(60);
  const result = { buffer: new ArrayBuffer(2), bytes: 2, checksum: 0 };
  send(endpoint, { kind: 'success', result });
  assert.equal(await bake, result);
  client.dispose();

  for (const options of [{ idleTimeoutMs: 100 }, { idleTimeoutMs: 100, timeoutMs: 90 }]) {
    const stalled = new SilentEndpoint();
    const client = new RadianceWorkerClient(stalled);
    const check = assert.rejects(client.bakeVolume(request, options), { code: 'WORKER_FAILED' });
    t.mock.timers.tick(70);
    send(stalled, { kind: 'progress', fraction: 0.4 });
    t.mock.timers.tick(10);
    send(stalled, { kind: 'progress', fraction: 0.4 });
    t.mock.timers.tick(options.timeoutMs ? 20 : 91);
    await check;
    assert.equal(stalled.terminated, 1);
    client.dispose();
  }
});

test('dispose settles pending requests and failed post marks the channel terminal', async () => {
  const endpoint = new SilentEndpoint();
  const client = new RadianceWorkerClient(endpoint);
  const pending = client.runTransferDiagnostic(new ArrayBuffer(2));
  client.dispose();
  await assert.rejects(pending, { code: 'WORKER_DISPOSED' });
  const broken = new SilentEndpoint();
  broken.postMessage = () => { throw Error('closed'); };
  const other = new RadianceWorkerClient(broken);
  await assert.rejects(other.runTransferDiagnostic(new ArrayBuffer(2)), { code: 'WORKER_FAILED' });
  assert.equal(other.getDiagnostics().transferredBytes, 0);
  assert.equal(broken.terminated, 1);
});

test('malformed response fails the channel without orphaning a promise', async () => {
  const endpoint = new SilentEndpoint();
  const client = new RadianceWorkerClient(endpoint);
  const pending = client.runTransferDiagnostic(new ArrayBuffer(2));
  endpoint.dispatchEvent(new MessageEvent('message', { data: { kind: 'failure', requestId: 1 } }));
  await assert.rejects(pending, { code: 'WORKER_FAILED' });
  assert.equal(client.getDiagnostics().inFlight, 0);
  assert.equal(endpoint.terminated, 1);
});
