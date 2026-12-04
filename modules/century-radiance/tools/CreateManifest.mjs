import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceInventory, manifestPath, exclusions } from './SourceInventory.mjs';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const output = join(root, manifestPath);
const files = await sourceInventory(root);
const manifest = {
  schema: 'century-radiance-source-manifest/v1',
  package: pkg.name,
  version: pkg.version,
  generatedAt: new Date().toISOString(),
  exclusions,
  fileCount: files.length,
  files,
};
await writeFile(output, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Wrote ${files.length} entries to ${output}`);
