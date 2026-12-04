import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

export const manifestPath = 'ledger/SOURCE-MANIFEST.json';
export const excludedDirectories = ['node_modules', '.git', 'dist', 'build', 'coverage', '.vite', '.cache', '.npm', '.pnpm-store', '.yarn', '__pycache__'];
export const exclusions = [...excludedDirectories, '*.tsbuildinfo', '*.log', 'ledger/SOURCE-MANIFEST.json'];

export async function sourceInventory(root) {
  const files = [];
  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const path = join(directory, entry.name);
      const name = relative(root, path).replaceAll('\\', '/');
      if (excludedDirectories.includes(entry.name) || name === manifestPath || /\.(tsbuildinfo|log)$/.test(entry.name)) continue;
      if (entry.isDirectory()) await walk(path);
      else if (entry.isFile()) {
        const body = await readFile(path);
        files.push({ path: name, bytes: body.length, sha256: createHash('sha256').update(body).digest('hex') });
      } else throw new Error(`Unsupported source entry: ${name}`);
    }
  }
  await walk(root);
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

export function compareInventory(manifest, actual) {
  const failures = [];
  if (!Array.isArray(manifest.files) || manifest.fileCount !== manifest.files.length) return ['Invalid manifest fileCount'];
  const expected = new Map();
  for (const entry of manifest.files) {
    if (expected.has(entry.path)) failures.push(`Duplicate: ${entry.path}`);
    expected.set(entry.path, entry);
  }
  for (const entry of actual) {
    const previous = expected.get(entry.path);
    if (!previous) failures.push(`Unlisted: ${entry.path}`);
    else if (previous.bytes !== entry.bytes || previous.sha256 !== entry.sha256) failures.push(`Changed: ${entry.path}`);
    expected.delete(entry.path);
  }
  for (const path of expected.keys()) failures.push(`Missing: ${path}`);
  return failures;
}
