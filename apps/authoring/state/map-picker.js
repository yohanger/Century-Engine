// @author: ArielByx
// Fecha: 28/11/2026
// Descripcion del archivo: Selección de posiciones sobre el mapa del editor.
import { store } from './state.js'

/** Abre el selector de punto sobre el mapa. Devuelve [x, null, z] (la Y es automática) o null si se cancela. */
export function pickOnMap({ title = '', point = null } = {}) {
  if (store.mapPick) closeMapPick(null)
  return new Promise((resolve) => { store.mapPick = { title, point, resolve } })
}
export function closeMapPick(value) { const m = store.mapPick; store.mapPick = null; m?.resolve(value) }
