import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build, resolveConfig } from 'vite'
import { validateEditorBundle } from './editor-bundle.mjs'

test('editor builds retain assets referenced by open windows and validate lazy dependencies', async (t) => {
  const parent = realpathSync(tmpdir())
  const root = mkdtempSync(path.join(parent, 'century-editor-bundle-'))
  t.after(() => {
    if (path.dirname(path.resolve(root)) === parent && path.basename(root).startsWith('century-editor-bundle-')) {
      rmSync(root, { recursive: true, force: true })
    }
  })
  const dist = path.join(root, 'dist')
  const { build: editor } = await resolveConfig({}, 'build')
  const lazy = path.join(root, 'panel.js')
  const entry = path.join(root, 'entry.js')
  writeFileSync(entry, "globalThis.openPanel = () => import('./panel.js')")
  mkdirSync(path.join(root, 'public'))

  const compile = async () => {
    const result = await build({
      root, configFile: false, base: './', logLevel: 'silent',
      build: { emptyOutDir: editor.emptyOutDir, manifest: editor.manifest, rollupOptions: { input: entry } },
    })
    const main = result.output.find(chunk => chunk.type === 'chunk' && chunk.isEntry)
    writeFileSync(path.join(dist, 'index.html'), `<script type="module" src="./${main.fileName}"></script>`)
    return result
  }
  const chunk = (result) => result.output.find(entry => entry.type === 'chunk' && entry.isDynamicEntry).fileName
  writeFileSync(lazy, 'export const label = "Anterior"')
  const first = chunk(await compile())
  validateEditorBundle(dist, 'index.html')

  writeFileSync(lazy, 'export const label = "Nueva"')
  const current = chunk(await compile())
  assert.notEqual(first, current)
  assert.ok(existsSync(path.join(dist, first)))
  validateEditorBundle(dist, 'index.html')

  rmSync(path.join(dist, current))
  assert.throws(() => validateEditorBundle(dist, 'index.html'), /falta dist\/assets\/panel-/)
})
