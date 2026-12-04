// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica declaraciones y referencias contextuales mediante el servicio real de TypeScript.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { virtualTsPath } from './fixtures/virtual-ts-path.mjs'
import { createRequire } from 'node:module'
import { projectDts, scriptOwnerTypes } from '../apps/authoring/vscode/files.js'
const require = createRequire(import.meta.url)
const plugin = require('../platforms/vscode-extension/lib/node-owner-types/index.js')
test('Servicio TS: declaraciones, referencias, completado, firma y diagnósticos', async () => {
  const { default: ts } = await import('typescript')
  const root = mkdtempSync(join(tmpdir(), 'century-typed-node-'))
  let service
  try {
    const workspace = join(root, '.levelforge'), folder = join(root, 'Assets/Scripts')
    mkdirSync(workspace); mkdirSync(folder, { recursive: true })
    const meta = { scenes: [{ id: 's' }], scripts: [{ id: 'script', folder: 'Assets/Scripts', name: 'script.js', execution: 'node' }] }
    const scenes = new Map([['s', { objects: [{ id: 'n', name: 'Jugador', type: 'characterbody3d' }, { id: 'l', name: 'Luz', type: 'light', scriptIds: ['script'] }, { id: 'child', name: 'Child', type: 'characterbody3d', parentId: 'l' }] }]])
    const file = virtualTsPath(join(folder, 'script.js')), api = virtualTsPath(join(workspace, 'api.d.ts')), project = virtualTsPath(join(workspace, 'project.d.ts'))
    const source = 'const p = game.node("Jugador");\np.velocity;\nconst l = game.node("Luz");\nl.velocity;\nconst dynamic = game.node("Jugador" + String(1));\ndynamic.velocity;\nnode.light;\nnode.velocity;\nnode.get_node("Child").velocity;\nconst ref = "Jugador"; game.node(ref).velocity;\n'
    const files = new Map([[file, source], [api, readFileSync(new URL('../apps/authoring/events/game-api.d.ts', import.meta.url), 'utf8')], [project, projectDts(meta, scenes)]])
    writeFileSync(join(workspace, 'script-owners.json'), scriptOwnerTypes(meta, scenes))
    const host = {
      getCompilationSettings: () => ({ allowJs: true, checkJs: true, noEmit: true, strict: false, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleDetection: ts.ModuleDetectionKind.Force, lib: ['lib.es2022.d.ts'] }),
      getScriptFileNames: () => [...files.keys()], getScriptVersion: () => '1',
      getScriptSnapshot(path) { const text = files.get(virtualTsPath(path)) ?? ts.sys.readFile(path); return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text) },
      getCurrentDirectory: () => root, getDefaultLibFileName: o => ts.getDefaultLibFilePath(o),
      fileExists: p => files.has(virtualTsPath(p)) || ts.sys.fileExists(p), readFile: p => files.get(virtualTsPath(p)) ?? ts.sys.readFile(p),
      readDirectory: ts.sys.readDirectory, directoryExists: ts.sys.directoryExists, getDirectories: ts.sys.getDirectories,
    }
    service = ts.createLanguageService(host)
    plugin({ typescript: ts }).create({ languageServiceHost: host, languageService: service, project: { getCurrentDirectory: () => root } })
    assert.deepEqual(service.getSemanticDiagnostics(api), [])
    assert.deepEqual(service.getSemanticDiagnostics(project), [])
    const errors = service.getSemanticDiagnostics(file).filter(d => d.code === 2339).map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
    assert.equal(errors.length, 3)
    for (const handle of ['LightNodeHandle', 'NodeHandle', 'LightNodeScriptHandle']) assert.ok(errors.some(e => e.includes(`type '${handle}'`) || e.includes(`type '${handle}Context`) || (handle === 'LightNodeScriptHandle' && e.includes('LightNodeScriptHandleContext'))), errors.join('\n'))
    const completions = service.getCompletionsAtPosition(file, source.indexOf('p.velocity') + 2, {})?.entries || []
    assert.ok(completions.some(e => e.name === 'velocity'))
    assert.ok(!completions.some(e => e.name === 'expose'))
    const signature = service.getSignatureHelpItems(file, source.indexOf('"Jugador"') + 1, undefined)
    assert.ok(signature?.items.some(item => item.suffixDisplayParts.some(p => p.text === 'CharacterBody3DHandle')))
  } finally { service?.dispose(); rmSync(root, { recursive: true, force: true }) }
})
