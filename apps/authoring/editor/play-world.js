// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Contexto temporal de gameplay y autorización de escrituras sobre datos de autoría.
import { strictJson } from '../../../engine/runtime/numeric-integrity.js'

export const copyWorldData = (data) => data === undefined ? undefined : JSON.parse(strictJson(data, 'PlayWorld'))
let active = null
const authoringWrites = new Set()

export function beginAuthoringWrite() {
  assertAuthoringWritable()
  let finish
  const pending = new Promise(resolve => { finish = resolve })
  authoringWrites.add(pending)
  return () => { authoringWrites.delete(pending); finish() }
}

export async function drainAuthoringWrites() {
  while (authoringWrites.size) await Promise.all([...authoringWrites])
}

export function activePlayWorld() { return active }
export function assertAuthoringWritable() {
  if (active) throw new Error('La persistencia editorial no está disponible durante Play Mode')
}

export class PlayWorld {
  constructor(editorProject, terrain) {
    if (active) throw new Error('Ya existe un PlayWorld activo')
    if (authoringWrites.size) throw new Error('Hay escrituras editoriales en curso')
    this.editorProject = editorProject
    this.editorTerrain = copyWorldData(terrain)
    this.project = copyWorldData(editorProject)
    this.scenes = new Map()
    active = this
  }
  remember(id, record) {
    if (active !== this) throw new Error('PlayWorld finalizado')
    this.scenes.set(id, copyWorldData(record))
  }
  async readScene(id, loader) {
    if (active !== this) throw new Error('PlayWorld finalizado')
    const record = this.scenes.has(id) ? this.scenes.get(id) : await loader(id)
    if (active !== this) throw new Error('PlayWorld finalizado')
    return record ? copyWorldData(record) : null
  }
  close() {
    if (active !== this) return false
    this.scenes.clear()
    this.project = null
    active = null
    return true
  }
}
