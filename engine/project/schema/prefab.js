import { uid } from '../../runtime/util.js'
import { validateNodeTree } from '../../runtime/nodes/hierarchy.js'
import { normalizeNodeMobility } from '../../runtime/nodes/mobility.js'

export function validateSignalConnections(value) {
  if (value === undefined) return []
  if (!Array.isArray(value)) throw new Error('signalConnections debe ser una lista de conexiones')
  const ids = new Set(), links = new Set()
  for (const [index, c] of value.entries()) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error(`Conexión de señal inválida en posición ${index}`)
    for (const key of ['id', 'emitterId', 'signal', 'receiverId', 'method']) {
      if (typeof c[key] !== 'string' || !c[key].trim() || c[key] !== c[key].trim()) {
        throw new Error(`Conexión ${index}: campo ${key} inválido`)
      }
    }
    if (ids.has(c.id)) throw new Error(`ID de conexión duplicado: ${c.id}`)
    ids.add(c.id)
    const unique = JSON.stringify([c.emitterId, c.signal, c.receiverId, c.method])
    if (links.has(unique)) throw new Error(`Conexión de señal duplicada: ${c.id}`)
    links.add(unique)
  }
  return value
}

/** Copia solo enlaces completamente internos y asigna identidad nueva a cada conexión. */
export function remapSignalConnections(connections, ids, makeId = () => uid('sig')) {
  const mapping = ids instanceof Map ? ids : new Map(Object.entries(ids || {}))
  return validateSignalConnections(connections || [])
    .filter((c) => mapping.has(c.emitterId) && mapping.has(c.receiverId))
    .map((c) => ({ ...c, id: makeId(), emitterId: mapping.get(c.emitterId), receiverId: mapping.get(c.receiverId) }))
}

/** Instancia el árbol persistido de un Prefab sin modificar el recurso original.
 * Compartida por el Editor y PlayMode; las conexiones solo pueden apuntar al subárbol.
 */
export function materializePrefab(pf, parentId = null, makeId = uid) {
  const source = pf?.objects
  if (!Array.isArray(source) || !source.length || source[0]?.parentId != null)
    throw new Error('Prefab inválido: debe contener una raíz sin padre')
  const ids = new Set(source.map(o => o?.id))
  if (ids.size !== source.length || ids.has(undefined) || source.some((o, i) => i && !ids.has(o.parentId)))
    throw new Error('Prefab inválido: identificadores o jerarquía incompatibles')
  validateNodeTree(source)
  const remap = new Map(source.map(o => [o.id, makeId()]))
  if (new Set(remap.values()).size !== remap.size) throw new Error('Prefab: colisión de identificadores')
  const objects = source.map((o, index) => {
    const copy = migrateNodeScripts(JSON.parse(JSON.stringify(o)))
    delete copy.prefabId; delete copy.prefabRev
    copy.id = remap.get(o.id)
    copy.parentId = index === 0 ? parentId : remap.get(o.parentId)
    return copy
  })
  return { objects, connections: remapSignalConnections(pf.signalConnections || [], remap) }
}

/** Normaliza la autoría de Scripts de Nodo sin perder identidades ni orden. */
export function migrateNodeScripts(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('Nodo inválido para migrar scripts')
  if (!Object.hasOwn(obj, 'scriptIds')) obj.scriptIds = obj.scriptId ? [obj.scriptId] : []
  if (!Array.isArray(obj.scriptIds) || obj.scriptIds.some(id => typeof id !== 'string' || !id.trim() || id !== id.trim()) ||
      new Set(obj.scriptIds).size !== obj.scriptIds.length) throw new Error(`Scripts de Nodo inválidos en ${obj.name || obj.id}`)
  delete obj.scriptId
  if (obj.type === 'atmovolume') {
    obj.type = 'node3d'
    obj.kind = 'node3d'
    delete obj.props?.exchange
  }
  if (obj.type === 'animationtree') {
    obj.position ??= [0, 0, 0]
    obj.rotation ??= [0, 0, 0]
    obj.scale ??= [1, 1, 1]
  }
  return normalizeNodeMobility(obj)
}
