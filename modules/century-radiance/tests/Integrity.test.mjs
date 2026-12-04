import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sourceInventory, compareInventory } from '../tools/SourceInventory.mjs';
import { checkBoundaries } from '../tools/CheckBoundaries.mjs';
import { discoverBrowser } from '../tools/BrowserDiscovery.mjs';

async function fixture(run) {
  const root = await mkdtemp(join(tmpdir(), 'radiance-test-'));
  try { await run(root); } finally { await rm(root, { recursive: true, force: true }); }
}

test('inventory excludes generated outputs and detects additions, changes, deletions and duplicates', () => fixture(async root => {
  await writeFile(join(root, 'source.ts'), 'source');
  await writeFile(join(root, 'other.ts'), 'other');
  for (const name of ['dist','build','node_modules','.vite']) {
    await mkdir(join(root,name)); await writeFile(join(root,name,'x.js'),'output');
  }
  const files = await sourceInventory(root);
  assert.equal(files.length, 2);
  const manifest = { fileCount: 2, files };
  assert.deepEqual(compareInventory(manifest, files), []);
  await writeFile(join(root,'source.ts'),'modified');
  await rm(join(root,'other.ts'));
  await writeFile(join(root,'new.ts'),'new');
  assert.deepEqual(compareInventory(manifest, await sourceInventory(root)).sort(), ['Changed: source.ts','Missing: other.ts','Unlisted: new.ts']);
  assert(compareInventory({fileCount:2,files:[files[0],files[0]]},files).some(v=>v.startsWith('Duplicate:')));
}));

test('boundary analyzer resolves allowed relative imports and rejects escapes and nonliteral imports', () => fixture(async root => {
  const src = join(root,'src'); await mkdir(src);
  await writeFile(join(src,'b.ts'),'export const b = 1;');
  await writeFile(join(src,'a.ts'),"import { b } from './b.js'; export { b };");
  assert.deepEqual(await checkBoundaries(src), []);
  await writeFile(join(root,'outside.ts'),'export const x=1;');
  await writeFile(join(src,'a.ts'),"export { x } from '../outside.js'; import('vue'); import(name); export type X = import('electron').Foo;");
  const failures = await checkBoundaries(src);
  assert.equal(failures.length,4,failures.join('\n'));
  assert(failures.some(x=>x.includes('outside source boundary')));
}));

test('browser discovery respects an explicit executable and rejects missing paths', async () => {
  assert.equal(await discoverBrowser({RADIANCE_QA_BROWSER:process.execPath}), process.execPath);
  await assert.rejects(discoverBrowser({RADIANCE_QA_BROWSER:join(tmpdir(),'missing-radiance-browser-executable')}), /not executable/);
});
