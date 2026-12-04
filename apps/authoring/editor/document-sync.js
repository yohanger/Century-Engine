// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Reconcilia texto externo con posiciones y finales de línea de CodeMirror.
import { Text } from '@codemirror/state'

export const normalizeDocumentText = text => String(text ?? '').replace(/\r\n?/g, '\n')

export function documentLineSeparator(text) {
  return /\r\n/.test(text) && !/(^|[^\r])\n|\r(?!\n)/.test(text) ? '\r\n' : '\n'
}

/** Un cambio contiguo conserva prefijo/sufijo, permitiendo mapear selección e historial sin sustituir todo el documento. */
export function externalDocumentChange(current, incoming) {
  const next = normalizeDocumentText(incoming)
  if (current === next) return null
  let from = 0, to = current.length, end = next.length
  while (from < to && from < end && current.charCodeAt(from) === next.charCodeAt(from)) from++
  while (to > from && end > from && current.charCodeAt(to - 1) === next.charCodeAt(end - 1)) { to--; end-- }
  return { from, to, insert: Text.of(next.slice(from, end).split('\n')) }
}
