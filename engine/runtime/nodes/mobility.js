// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Movilidad de autoría y resolución de la movilidad espacial efectiva en una jerarquía.
const fixed = new Set(['terrain', 'staticbody3d', 'sphereReflectionCapture', 'boxReflectionCapture', 'lightmassImportanceVolume', 'skyMap'])
const moving = new Set(['rigidbody3d', 'characterbody3d'])
const legacyLight = { baked: 'Static', mixed: 'Stationary', dynamic: 'Movable' }
const spatial = new Set(['node3d','sceneInstance','group','primitive','mesh','model','road','text','light','skyLight','skyMap','sphereReflectionCapture','boxReflectionCapture','lightmassImportanceVolume','terrain','staticbody3d','rigidbody3d','characterbody3d','area3d','collisionshape3d','event','gameplayObject','camera','spawn','sprite3d','nature','water','decal','trigger','postvolume','vfx','fluidContainer','audio','cameraShake','critters','navigation','subtract','meshSubtract','canvas'])
const staticOnly = Object.freeze(['Static']), movableOnly = Object.freeze(['Movable'])
const both = Object.freeze(['Static', 'Movable']), all = Object.freeze(['Static', 'Stationary', 'Movable'])
export function mobilityOptions(obj) {
  if (!obj || !spatial.has(obj.type)) return []
  if (fixed.has(obj.type)) return staticOnly
  if (moving.has(obj.type) || (obj.type === 'light' && obj.light?.type === 'area')) return movableOnly
  if (obj.type === 'light' || obj.type === 'skyLight') return all
  return both
}
export function authoredMobility(obj) {
  const options = mobilityOptions(obj)
  if (!options.length) return null
  if (options.includes(obj.mobility)) return obj.mobility
  return options.includes('Movable') ? 'Movable' : 'Static'
}
export function normalizeNodeMobility(obj) {
  if (!mobilityOptions(obj).length) return obj
  if (obj.type === 'light' && obj.mobility == null && obj.light?.mode) obj.mobility = legacyLight[obj.light.mode]
  obj.mobility = authoredMobility(obj)
  if (obj.type === 'light' && obj.light) delete obj.light.mode
  if (obj.gi === 'off' && obj.receiveIndirect == null) obj.receiveIndirect = false
  delete obj.gi
  return obj
}
export function mobilityResolver(objects) {
  const byId = new Map(objects.map(obj => [obj.id, obj])), memo = new Map(), visiting = new Set()
  function resolve(obj) {
    if (!obj) return null
    if (memo.has(obj.id)) return memo.get(obj.id)
    if (visiting.has(obj.id)) throw Error(`Ciclo de movilidad: ${obj.id}`)
    visiting.add(obj.id)
    const own = authoredMobility(obj), parent = obj.parentId ? byId.get(obj.parentId) : null
    if (obj.parentId && !parent) throw Error(`Padre de movilidad inexistente: ${obj.parentId}`)
    const inherited = resolve(parent)
    // Stationary mantiene una transformación fija; solo un ancestro móvil cambia la clasificación espacial.
    const value = inherited === 'Movable' ? 'Movable' : own ?? inherited
    memo.set(obj.id, value)
    visiting.delete(obj.id)
    return value
  }
  return resolve
}
