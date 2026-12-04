import ts from 'typescript';
import { realpathSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function checkBoundaries(sourceRoot) {
  const root = realpathSync(sourceRoot);
  const failures = [];
  const files = [];
  const options = { module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, allowJs: true };
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isSymbolicLink()) failures.push(`Symbolic link in source: ${relative(root, path)}`);
      else if (entry.isDirectory()) await walk(path);
      else if (/\.[cm]?[jt]sx?$/.test(entry.name)) files.push(path);
    }
  }
  await walk(root);
  for (const path of files) {
    const source = ts.createSourceFile(path, await readFile(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const name = relative(root, path).replaceAll('\\', '/');
    const fail = (message) => failures.push(`${name}: ${message}`);
    const inspect = (specifier) => {
      if (specifier === 'node:worker_threads' && name === 'workers/RadianceNodeWorker.ts') return;
      if (!specifier.startsWith('./') && !specifier.startsWith('../')) return fail(`external dependency ${specifier}`);
      const target = ts.resolveModuleName(specifier, path, options, ts.sys).resolvedModule;
      if (!target) return fail(`unresolved import ${specifier}`);
      const resolved = realpathSync(target.resolvedFileName);
      const rel = relative(root, resolved);
      if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) fail(`outside source boundary ${specifier}`);
    };
    const literal = (node) => node && ts.isStringLiteralLike(node);
    function visit(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
        if (literal(node.moduleSpecifier)) inspect(node.moduleSpecifier.text);
        else fail('non-literal module specifier');
      } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
        const arg = node.moduleReference.expression;
        if (literal(arg)) inspect(arg.text); else fail('non-literal import equals');
      } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && literal(node.argument.literal)) {
        inspect(node.argument.literal.text);
      } else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) && node.expression.text === 'require'))) {
        const arg = node.arguments[0];
        if (literal(arg)) inspect(arg.text); else fail('non-literal dynamic import or require');
      }
      ts.forEachChild(node, visit);
    }
    for (const ref of source.referencedFiles) inspect(ref.fileName.startsWith('.') ? ref.fileName : `./${ref.fileName}`);
    for (const ref of source.typeReferenceDirectives) fail(`external type reference ${ref.fileName}`);
    visit(source);
  }
  return failures;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const failures = await checkBoundaries(resolve(dirname(fileURLToPath(import.meta.url)), '../src'));
  if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
  else console.log('PASS: resolved source imports respect the independent module boundary');
}
