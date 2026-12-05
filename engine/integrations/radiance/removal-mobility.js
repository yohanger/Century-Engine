/** El árbol de autoría ya puede pertenecer a otra escena. Usar el registro anterior. */
export function removedNodeMobility(node, receivers) {
  let known = false
  const pending = node ? [node] : []
  while (pending.length) {
    const child = pending.pop()
    if (child.visible === false || child.userData?.helper || child.userData?.isMeshBody === false) continue
    if (child.isMesh) {
      // Una geometría sin clasificación previa se invalida de forma conservadora.
      if (receivers.get(child)?.mobility !== 'Movable') return 'Static'
      known = true
    }
    pending.push(...(child.children || []))
  }
  return known ? 'Movable' : 'Static'
}
