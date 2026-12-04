import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const referencedAssets = /(?:src|href)\s*=\s*["']((?:\.\/)?assets\/[^"']+)["']/g

function requireAsset(dist, asset, owner) {
  const relative = path.relative(dist, path.resolve(dist, asset))
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw Error(`ruta de recurso inválida en ${owner}: ${asset}`)
  }
  if (!statSync(path.join(dist, relative), { throwIfNoEntry: false })?.isFile()) {
    throw Error(`falta dist/${asset}, requerido por ${owner}`)
  }
}

export function validateEditorBundle(dist, entry) {
  const html = readFileSync(path.join(dist, entry), 'utf8')
  const assets = new Set(Array.from(html.matchAll(referencedAssets), ([, asset]) =>
    decodeURIComponent(asset.split(/[?#]/)[0].replace(/^\.\//, ''))))
  for (const asset of assets) requireAsset(dist, asset, entry)

  const manifestFile = path.join(dist, '.vite', 'manifest.json')
  let manifest
  try { manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) }
  catch (error) {
    if (error.code === 'ENOENT') throw Error('falta el manifiesto de recursos .vite/manifest.json')
    throw error
  }

  // El HTML mantiene su ruta entre builds, pero tiene que enlazar el entry
  // publicado por el mismo manifiesto que usaremos para revisar sus dependencias.
  const entryChunk = Object.values(manifest).find(chunk =>
    chunk.isEntry && chunk.file && assets.has(chunk.file))
  if (!entryChunk) throw Error(`el manifiesto no corresponde a ${entry}`)

  const visited = new Set()
  const visit = (chunk) => {
    if (visited.has(chunk)) return
    visited.add(chunk)
    for (const asset of [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])]) {
      requireAsset(dist, asset, chunk.src ?? chunk.file)
    }
    for (const id of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) {
      const dependency = manifest[id]
      if (!dependency) throw Error(`falta la entrada ${id} en el manifiesto de recursos`)
      visit(dependency)
    }
  }
  visit(entryChunk)
}
