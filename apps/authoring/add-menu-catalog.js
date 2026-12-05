// Proyección del registro de nodos para Shift+A (modo objeto).
// No es un segundo registro: conserva los tipos y claves del sistema existente.
/** Mesh se crea una sola vez; sus formas se eligen en el Inspector. */
export function shiftANodeCatalog(definitions = []) {
  const items = []

  for (const def of definitions) {
    if (def.type === 'model' || def.creatable === false) continue // La sección de modelos importados es independiente.
    const category = def.category, subcategory = def.subcategory
    if (def.kinds) {
      for (const [kind, variant] of Object.entries(def.kinds)) {
        items.push({ category, subcategory, type: def.type, kind, label: variant.label, icon: variant.icon })
      }
    } else {
      items.push({ category, subcategory, type: def.type, kind: def.type,
        label: def.type === 'group' ? 'Grupo vacío' : def.label, icon: def.icon })
    }
  }
  return items
}

/** Proyecta subcategorías declaradas sin duplicar la clasificación de tipos. */
export function groupCatalogItems(items) {
  const groups = new Map()
  for (const item of items) {
    if (!groups.has(item.category)) groups.set(item.category, [])
    const list = groups.get(item.category)
    if (!item.subcategory) { list.push(item); continue }
    let sub = list.find(entry => entry.children && entry.label === item.subcategory)
    if (!sub) { sub = { label: item.subcategory, icon: item.icon, children: [] }; list.push(sub) }
    sub.children.push(item)
  }
  return groups
}
