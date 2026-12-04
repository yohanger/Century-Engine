// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Define y resuelve las propiedades de contacto compartidas de cuerpos físicos.
export const PHYSICS_MATERIAL_FOLDER = 'Assets/PhysicsMaterials'
export const acceptsPhysicsMaterial = type => type === 'staticbody3d' || type === 'rigidbody3d'

export function normalizePhysicsMaterial(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      typeof value.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,127}$/.test(value.id) || typeof value.name !== 'string' ||
      !/\.physmaterial$/i.test(value.name) || /[\\/:*?"<>|\x00-\x1f]/.test(value.name) || value.name.startsWith('.') ||
      typeof value.folder !== 'string' || !/^Assets(?:\/[^/]+)*$/.test(value.folder) ||
      value.folder.split('/').some(part => part === '.' || part === '..' || /[\\:*?"<>|\x00-\x1f]/.test(part)))
    throw new Error('Physics Material: identidad inválida')
  for (const key of ['friction', 'restitution']) {
    if (!Number.isFinite(value[key]) || value[key] < 0 || value[key] > 1)
      throw new Error(`Physics Material: ${key} fuera de rango`)
  }
  const { id, name, folder, friction, restitution } = value
  return { id, name, folder, friction, restitution }
}
export function normalizePhysicsMaterials(values) {
  if (values === undefined) return []
  if (!Array.isArray(values)) throw new Error('Physics Materials: colección inválida')
  const ids = new Set()
  return values.map(value => {
    const material = normalizePhysicsMaterial(value)
    if (ids.has(material.id)) throw new Error('Physics Material: ID duplicado')
    ids.add(material.id)
    return material
  })
}
export function resolvePhysicsContact(object, materials = []) {
  const props = object.props || {}, id = props.physicsMaterialId
  if (id === undefined || id === '') return props
  if (!acceptsPhysicsMaterial(object.type) || typeof id !== 'string') throw new Error('Physics Material: consumidor inválido')
  const resource = materials.find(value => value.id === id)
  if (!resource) throw new Error(`Physics Material inexistente: ${id}`)
  const { friction, restitution } = normalizePhysicsMaterial(resource)
  return { ...props, friction, restitution }
}
export function validatePhysicsMaterialReferences(objects, materials) {
  for (const object of objects || []) if (object.props?.physicsMaterialId !== undefined)
    resolvePhysicsContact(object, materials)
}
