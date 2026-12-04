// Copia a la extensión de VS Code lo que comparte con la aplicación: la API (game-api.d.ts) y el lector del .d.ts.
// Uso: node scripts/sync-extension.mjs         (los tests comprueban que las copias no se han quedado atrás)
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { parseDts } from '../apps/authoring/editor/types-dts.js'
const r = (p) => new URL('../' + p, import.meta.url)
copyFileSync(r('apps/authoring/events/game-api.d.ts'), r('platforms/vscode-extension/media/game-api.d.ts'))
writeFileSync(r('platforms/vscode-extension/lib/apiParse.mjs'), readFileSync(r('apps/authoring/events/apiParse.js'), 'utf8'))
// El plugin TypeScript consume la misma gramática de directivas que el runtime.
const editables = readFileSync(r('engine/runtime/scene/script-editables.js'), 'utf8')
writeFileSync(r('platforms/vscode-extension/lib/node-owner-types/script-editables.cjs'), '// Generado por scripts/sync-extension.mjs desde script-editables.js.\n' + editables.replace(/^export function /gm, 'function ') + '\nmodule.exports = { analyzeScriptEditables }\n')
const { interfaces } = parseDts(readFileSync(r('apps/authoring/events/game-api.d.ts'), 'utf8'))
const types = {}, owners = {}
for (const [name, definition] of interfaces) {
  const discriminator = definition.members.find(member => member.name === 'type')?.type
  const type = /^'([^']+)'$/.exec(discriminator || '')?.[1]
  if (!type) continue
  if (definition.extends.includes('NodeHandle')) types[type] = name
  if (definition.extends.includes('NodeScriptHandle')) owners[type] = name
}
for (const [type, handle] of Object.entries(types)) {
  if (!owners[type] || !interfaces.get(owners[type]).extends.includes(handle)) throw Error(`Handle propietario no definido: ${type}`)
}
writeFileSync(r('apps/authoring/events/node-handle-types.js'), '// @author: ArielByx\n// Fecha: 01/12/2026\n// Descripcion del archivo: Proyección de discriminadores y handles públicos de scripting.\n// Generado por scripts/sync-extension.mjs desde game-api.d.ts.\n' +
  `export const NODE_HANDLE_TYPES = Object.freeze(${JSON.stringify(types, null, 2)})\nexport const NODE_OWNER_TYPES = Object.freeze(${JSON.stringify(owners, null, 2)})\n`)
console.log('✓ extensión actualizada')
