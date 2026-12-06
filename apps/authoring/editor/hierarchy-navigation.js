// @author: ArielByx
// Fecha: 05/12/2026
// Descripcion del archivo: Navegación reversible de la selección por relaciones padre-hijo.

export function createHierarchyNavigation({ store, getObject, selectObject, watch }) {
  let route = [], index = -1, project = null, projectId = null, sceneId = null, stop = null
  const reset = () => {
    stop?.(); stop = null
    route = []; index = -1; project = null; projectId = null; sceneId = null
  }
  const selectable = id => {
    const node = id ? getObject(id) : null
    return node && !node.sceneInstanceOwner && node.type !== 'terrain' ? node : null
  }
  const selectionContext = () => !store.sceneSel && !store.terrainSel && !store.projSel && !store.audioInspector && !store.temporalSelection && !store.chunkSelection
  const valid = () => {
    if (index < 0 || project !== store.project || projectId !== store.project?.id || sceneId !== store.project?.activeSceneId || !selectionContext() ||
        store.selectedId !== route[index]?.id || store.selectedIds.length !== 1 || store.selectedIds[0] !== store.selectedId) return false
    return route.every(entry => {
      const node = selectable(entry.id)
      return node && (node.parentId || null) === entry.parentId
    })
  }
  const entry = node => ({ id: node.id, parentId: node.parentId || null })
  function move(direction) {
    if (route.length && !valid()) reset()
    if (!store.project || !selectionContext() || !store.selectedIds.includes(store.selectedId)) return false
    const current = selectable(store.selectedId)
    if (!current) return false
    let destination, nextRoute, nextIndex
    if (direction === 'up') {
      destination = selectable(current.parentId)
      if (!destination || destination.id === current.id) return false
      nextRoute = route.length ? [...route] : [entry(current)]
      nextIndex = index < 0 ? 1 : index + 1
      if (nextIndex === nextRoute.length) {
        if (nextRoute.some(item => item.id === destination.id)) { reset(); return false }
        nextRoute.push(entry(destination))
      } else if (nextRoute[nextIndex].id !== destination.id) { reset(); return false }
    } else if (direction === 'down') {
      if (index <= 0) return false
      nextRoute = route; nextIndex = index - 1
      destination = selectable(nextRoute[nextIndex].id)
      if (!destination || destination.parentId !== current.id) { reset(); return false }
    } else return false
    // La selección propia no invalida el recorrido; los cambios externos sí.
    reset()
    selectObject(destination.id)
    route = nextRoute; index = nextIndex; project = store.project; projectId = project?.id; sceneId = project?.activeSceneId
    if (!valid()) { reset(); return false }
    if (store.treeState) store.treeState.rootOpen = true
    // Solo se observan la selección, el contexto y los padres que forman la ruta.
    stop = watch(valid, ok => { if (!ok) reset() }, { flush: 'sync' })
    return true
  }
  return { move, reset }
}
