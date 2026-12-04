// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Normaliza las claves virtuales de los hosts de pruebas TypeScript.
import { resolve } from 'node:path'

export function virtualTsPath(path) {
  return resolve(path).replaceAll('\\', '/')
}
