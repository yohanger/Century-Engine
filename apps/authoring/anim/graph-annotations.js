import { uid } from '../../../engine/runtime/util.js'

export function addGraphAnnotation(graph, scope, kind, point) {
  const layout = graph.editor ??= { annotations: [], cables: {} }
  layout.annotations.push({ id: uid('annotation'), scope, kind, ...point, title: kind === 'group' ? 'Grupo' : 'Comentario' })
}

export function patchGraphAnnotation(graph, id, patch) {
  const item = graph.editor?.annotations.find(item => item.id === id)
  if (item) Object.assign(item, patch)
}

export function removeGraphAnnotation(graph, id) {
  graph.editor.annotations = graph.editor.annotations.filter(item => item.id !== id)
}

export function moveGraphAnnotation(graph, item, dx, dy, members) {
  patchGraphAnnotation(graph, item.id, { x: item.x + dx, y: item.y + dy })
  if (item.kind !== 'group') return
  for (const member of members) {
    if (member.x >= item.x && member.y >= item.y + 30 &&
        member.x + member.width <= item.x + item.width && member.y + member.height <= item.y + item.height) {
      const nested = graph.editor.annotations.find(candidate => candidate.id === member.id)
      Object.assign(nested ?? member.record, { x: member.x + dx, y: member.y + dy })
    }
  }
}
