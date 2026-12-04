// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Geometría editorial de conexiones, recorridos y manipuladores de grafos.
const p = (x, y) => ({ x, y })
const same = (a, b) => a.x === b.x && a.y === b.y
const mid = (a, b) => p((a.x + b.x) / 2, (a.y + b.y) / 2)
const pair = a => `${a.x} ${a.y}`
const normals = { top: p(0, -1), right: p(1, 0), bottom: p(0, 1), left: p(-1, 0) }
export function graphAnchor(box, side, offset = 0) {
  const n = normals[side]
  return p(box.x + box.width * (1 + n.x) / 2 + Math.abs(n.y) * offset,
    box.y + box.height * (1 + n.y) / 2 + Math.abs(n.x) * offset)
}
export function nearestGraphSide(box, at) {
  return Object.keys(normals).reduce((best, side) => {
    const anchor = graphAnchor(box, side)
    const distance = Math.hypot(anchor.x - at.x, anchor.y - at.y)
    return distance < best.distance ? { side, distance } : best
  }, { distance: Infinity }).side
}
export function translatedCableStyle(style, from, to, originalFrom, originalTo) {
  if (!style.points?.length || !originalFrom || !originalTo) return style
  const dx = from.x - originalFrom.x, dy = from.y - originalFrom.y
  if ((!dx && !dy) || to.x - originalTo.x !== dx || to.y - originalTo.y !== dy) return style
  return { ...style, points: style.points.map(point => p(point.x + dx, point.y + dy)) }
}
export function fitGraphCamera(boxes, width, height, padding = 64) {
  if (!boxes.length || width <= 0 || height <= 0) return null
  const left = Math.min(...boxes.map(box => box.x)), top = Math.min(...boxes.map(box => box.y))
  const right = Math.max(...boxes.map(box => box.x + box.width)), bottom = Math.max(...boxes.map(box => box.y + box.height))
  const zoom = Math.max(.18, Math.min(1, (width - padding * 2) / Math.max(1, right - left), (height - padding * 2) / Math.max(1, bottom - top)))
  return { zoom, x: (width - (left + right) * zoom) / 2, y: (height - (top + bottom) * zoom) / 2 }
}

function orthogonal(start, end, points) {
  if (!points.length) {
    const x = (start.x + end.x) / 2
    return [start, p(x, start.y), p(x, end.y), end]
  }
  const result = [start]
  for (const next of [...points, end]) {
    const last = result.at(-1)
    if (last.x !== next.x && last.y !== next.y) result.push(p(next.x, last.y))
    if (!same(result.at(-1), next)) result.push(next)
  }
  return result
}
export function graphCableGeometry(start, end, style = {}, direction = 1) {
  const type = style.type || 'curve', points = style.points || []
  const from = normals[style.fromSide] || p(direction, 0)
  const to = normals[style.toSide] || p(-direction, 0)
  let route = [start, ...points, end], path = `M ${pair(start)}`
  let bodyPoints
  if (type === 'elbow') {
    if (!points.length && (style.fromSide || style.toSide)) {
      const first = p(start.x + from.x * 24, start.y + from.y * 24)
      const last = p(end.x + to.x * 24, end.y + to.y * 24)
      route = [start, ...orthogonal(first, last, []), end].filter((point, i, all) => !i || !same(point, all[i - 1]))
    } else route = orthogonal(start, end, points)
    path += route.slice(1).map(point => ` L ${pair(point)}`).join('')
  } else if (type === 'straight') {
    path += route.slice(1).map(point => ` L ${pair(point)}`).join('')
  } else if (!points.length) {
    const reach = Math.max(28, Math.max(Math.abs(end.x - start.x), Math.abs(end.y - start.y)) * .44)
    const first = p(start.x + from.x * reach, start.y + from.y * reach)
    const second = p(end.x + to.x * reach, end.y + to.y * reach)
    path += ` C ${pair(first)}, ${pair(second)}, ${pair(end)}`
    bodyPoints = [1 / 3, 2 / 3].map(t => {
      const u = 1 - t
      const at = axis => u ** 3 * start[axis] + 3 * u * u * t * first[axis] + 3 * u * t * t * second[axis] + t ** 3 * end[axis]
      return p(at('x'), at('y'))
    })
  } else {
    for (let i = 0; i < route.length - 1; i++) {
      const a = route[Math.max(0, i - 1)], b = route[i], c = route[i + 1], d = route[Math.min(route.length - 1, i + 2)]
      const q1 = p(b.x + (c.x - a.x) / 6, b.y + (c.y - a.y) / 6)
      const q2 = p(c.x - (d.x - b.x) / 6, c.y - (d.y - b.y) / 6)
      const reach = Math.min(36, Math.hypot(c.x - b.x, c.y - b.y) / 3)
      if (i === 0 && style.fromSide) Object.assign(q1, p(b.x + from.x * reach, b.y + from.y * reach))
      if (i === route.length - 2 && style.toSide) Object.assign(q2, p(c.x + to.x * reach, c.y + to.y * reach))
      path += ` C ${pair(q1)}, ${pair(q2)}, ${pair(c)}`
    }
  }
  const segments = type === 'elbow' ? route.slice(1, -2).flatMap((a, i) => {
    const b = route[i + 2]
    return same(a, b) ? [] : [{ index: i + 1, ...mid(a, b), axis: a.x === b.x ? 'x' : 'y' }]
  }) : []
  bodyPoints ??= type === 'elbow' ? route.slice(1, -1) : points
  bodyPoints = bodyPoints.filter((point, i, list) => !i || !same(point, list[i - 1]))
  if (bodyPoints.length === 1) bodyPoints = [mid(start, bodyPoints[0]), bodyPoints[0], mid(bodyPoints[0], end)]
  if (!bodyPoints.length) bodyPoints = [mid(start, mid(start, end)), mid(mid(start, end), end)]
  return { start, end, path, route, points, segments, bodyPoints, center: points[Math.floor(points.length / 2)] || mid(start, end) }
}
export function moveCableSegment(geometry, index, axis, delta) {
  const route = geometry.route.map(point => ({ ...point }))
  if (index <= 0 || index + 1 >= route.length - 1 || !['x', 'y'].includes(axis)) return geometry.points
  route[index][axis] += delta
  route[index + 1][axis] += delta
  const points = route.slice(1, -1)
  return points.length <= 32 ? points : geometry.points
}
export function moveCableBody(geometry, dx, dy) {
  const points = geometry.bodyPoints.length <= 32 ? geometry.bodyPoints : geometry.points
  return points.map(point => p(point.x + dx, point.y + dy))
}
export function addCablePoint(geometry, at) {
  if (geometry.points.length >= 32) return geometry.points
  const points = geometry.points.map(point => ({ ...point }))
  const path = [geometry.start, ...points, geometry.end]
  let best = Infinity, insert = 0
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dy = b.y - a.y
    const t = Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
    const d = (at.x - a.x - t * dx) ** 2 + (at.y - a.y - t * dy) ** 2
    if (d < best) { best = d; insert = i }
  }
  points.splice(insert, 0, { ...at })
  return points
}
