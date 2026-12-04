// Huella reproducible de las entradas propias del bundle del Editor.
// Se comparte entre el build de Vite y el launcher: nunca depende del mtime.
import { createHash } from 'node:crypto'
import { readdirSync, lstatSync, readFileSync, existsSync } from 'node:fs'
import path from 'node:path'

const SOURCE_DIRS = ['apps/editor', 'apps/authoring', 'apps/runtime-app', 'apps/shared', 'apps/assets', 'engine', 'public']
const SOURCE_FILES = ['index.html', 'vite.config.js', 'package.json', 'package-lock.json']
export const BUILD_MANIFEST_NAME = 'build-source-manifest.json'

function sourceFiles(root, extraDirs = [], extraFiles = []) {
  const files = [...SOURCE_FILES, ...extraFiles]
  const visit = relative => {
    for (const item of readdirSync(path.join(root, relative)).sort()) {
      const name = `${relative}/${item}`
      const stat = lstatSync(path.join(root, name))
      if (stat.isDirectory()) visit(name)
      else if (stat.isFile()) files.push(name)
      // No seguir enlaces simbólicos: el SOURCE_BASELINE es un árbol de archivos propio.
    }
  }
  for (const directory of [...SOURCE_DIRS, ...extraDirs]) visit(directory)
  const radiance = 'modules/century-radiance'
  if (existsSync(path.join(root, radiance, 'adapters/browser.ts'))) {
    for (const directory of ['src', 'adapters']) visit(`${radiance}/${directory}`)
    files.push(`${radiance}/package.json`)
  }
  const trianghor = 'modules/trianghor'
  if (existsSync(path.join(root, trianghor, 'package.json'))) {
    visit(`${trianghor}/src`)
    files.push(`${trianghor}/package.json`)
  }
  return files.sort()
}

export function editorSourceFingerprint(root) {
  const patch = 'scripts/prepare-three-context-ownership.mjs'
  const files = sourceFiles(root, [], existsSync(path.join(root, patch)) ? [patch] : [])
  const hash = createHash('sha256')
  for (const relative of files) {
    const content = readFileSync(path.join(root, relative))
    hash.update(relative).update('\0').update(String(content.length)).update('\0').update(content)
  }
  return { sha256: hash.digest('hex'), fileCount: files.length }
}

/** Huella por archivo para distinguir cambios reales de notificaciones del sistema de archivos. */
export function qaSourceInventory(root) {
  const extra = ['runtime.html', 'modules/century-radiance/package-lock.json'].filter(name => existsSync(path.join(root, name)))
  const files = sourceFiles(root, ['scripts'], extra)
  return new Map(files.map(relative => [relative, createHash('sha256').update(readFileSync(path.join(root, relative))).digest('hex')]))
}

export function qaSourceDifferences(before, after) {
  return [...new Set([...before.keys(), ...after.keys()])].sort().filter(name => before.get(name) !== after.get(name)).map(name => ({name, before:before.get(name) ?? null, after:after.get(name) ?? null}))
}

export function qaSourceEvent(root, inventory, filename) {
  const relative = path.relative(root, filename).replaceAll('\\', '/')
  if (!inventory.has(relative) && !/^(apps\/|engine\/|public\/|scripts\/|modules\/century-radiance\/(src|adapters)\/|(?:index|runtime)\.html$|vite\.config\.js$|package(-lock)?\.json$)/.test(relative)) return null
  let current = null
  try { current = createHash('sha256').update(readFileSync(path.join(root,relative))).digest('hex') }
  catch(error) { if (error.code !== 'ENOENT') throw error }
  const previous = inventory.get(relative) ?? null
  return {name:relative, before:previous, after:current, changed:previous!==current}
}

export function editorBuildStatus(root, dist = path.join(root, 'dist')) {
  const filename = path.join(dist, BUILD_MANIFEST_NAME)
  if (!existsSync(filename)) return { state: 'unknown', reason: `Falta dist/${BUILD_MANIFEST_NAME} (compilación anterior sin huella)` }
  let manifest
  try {
    manifest = JSON.parse(readFileSync(filename, 'utf8'))
    if (manifest.schema !== 1 || !/^[a-f0-9]{64}$/.test(manifest.sha256) ||
        !Number.isInteger(manifest.fileCount) || manifest.fileCount < 1 || typeof manifest.packageVersion !== 'string') {
      throw new Error('formato de manifiesto inválido')
    }
  } catch (error) { return { state: 'unknown', reason: `No se puede verificar dist/${BUILD_MANIFEST_NAME}: ${error.message}` } }
  try {
    const current = editorSourceFingerprint(root)
    const packageVersion = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version
    if (manifest.sha256 !== current.sha256 || manifest.fileCount !== current.fileCount || manifest.packageVersion !== packageVersion) {
      return { state: 'outdated', compiledVersion: manifest.packageVersion, currentVersion: packageVersion }
    }
    return { state: 'current', compiledVersion: packageVersion }
  } catch (error) { return { state: 'unknown', reason: `No se pudo inspeccionar el código fuente: ${error.message}` } }
}
