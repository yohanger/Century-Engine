import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceInventory, manifestPath, compareInventory } from './SourceInventory.mjs';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const manifest = JSON.parse(await readFile(join(root, manifestPath), 'utf8'));
const failures = compareInventory(manifest, await sourceInventory(root));
if (failures.length) {
  console.error(`FAIL: ${failures.length} manifest discrepancies\n${failures.join('\n')}`);
  process.exitCode = 1;
} else console.log(`PASS: ${manifest.fileCount} manifest entries match size and SHA-256`);
