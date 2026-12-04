import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source = await readFile(new URL('../examples/playground/Diagnostics.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const { FrameMeter, OperationLog, diagnosticJson, diagnosticFilename, copyText } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

test('frame metrics use observed intervals and distinguish CPU submission', () => {
  const meter = new FrameMeter();
  assert.equal(meter.sample(0, 5), null);
  for (let i = 1; i < 25; i++) assert.equal(meter.sample(i * 20, 3), null);
  assert.deepEqual(meter.sample(500, 3), { samples: 25, fps: 50, rafMs: 20, renderCpuMs: 3 });
  assert.equal(meter.sample(5000, 4), null);
  assert.equal(meter.sample(5020, 4), null);
  meter.reset(); assert.equal(meter.sample(5050, 5), null);
});
test('operation log is bounded, snapshot independent and clearable', () => {
  const log = new OperationLog(2);
  log.add('Info', 'First', 'a'); log.add('Error', 'Second', 'b'); log.add('Info', 'Third', 'c');
  assert.equal(log.text(), '[b] [Error] Second\n[c] [Info] Third');
  const snapshot = log.snapshot(); snapshot[0].message = 'edited';
  assert.equal(log.snapshot()[0].message, 'Second');
  log.clear(); assert.deepEqual(log.snapshot(), []);
});
test('diagnostic JSON preserves nested values and unavailable measurements', () => {
  const report = { timestamp: '2026-11-27T12:00:00.000Z', radiance: { state: 'ready', worker: { transferredBytes: 4194304 } }, performance: { gpuTimeMs: null } };
  assert.deepEqual(JSON.parse(diagnosticJson(report)), report);
  assert.equal(diagnosticFilename(report.timestamp), 'century-radiance-2026-11-27T12-00-00-000Z.json');
});
test('copy uses the complete text and propagates fallback failure', async () => {
  let copied;
  await copyText('full\nJSON', {}, { writeText: async value => { copied = value; } });
  assert.equal(copied, 'full\nJSON');
  let removed = false;
  const field = { style: {}, select() {}, remove() { removed = true; } };
  const original = globalThis.HTMLElement;
  globalThis.HTMLElement = class {};
  try {
    const doc = { activeElement: null, createElement: () => field, body: { append() {} }, execCommand: () => false };
    await assert.rejects(copyText('report', doc, { writeText: async () => { throw new Error('denied'); } }), /no permitió copiar/);
    assert.equal(field.value, 'report'); assert.equal(removed, true);
    doc.execCommand = () => true;
    await copyText('fallback', doc);
    assert.equal(field.value, 'fallback');
  } finally { if (original === undefined) delete globalThis.HTMLElement; else globalThis.HTMLElement = original; }
});
test('root entry targets the real playground and build preserves both validation entries', async () => {
  const root = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const playground = await readFile(new URL('../examples/playground/index.html', import.meta.url), 'utf8');
  const config = await readFile(new URL('../vite.config.mjs', import.meta.url), 'utf8');
  const main = await readFile(new URL('../examples/playground/main.ts', import.meta.url), 'utf8');
  assert.match(root, /http-equiv="refresh" content="0; url=\.\/examples\/playground\/index\.html"/);
  assert.match(config, /root:.*\.\/index\.html/); assert.match(config, /tests\/browser\/index\.html/);
  const ids = [...playground.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, id] of main.matchAll(/requireElement<[^>]+>\('#([^']+)'\)/g)) assert(ids.includes(id), `Missing #${id}`);
  for (const id of ['copy', 'export', 'copy-log', 'clear-log', 'objects', 'performance', 'viewport']) assert(ids.includes(id));
});
