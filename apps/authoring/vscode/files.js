// Archivos que Century deja en la carpeta del proyecto para que VS Code conozca la API y los nombres del proyecto.
//
//   Assets/Scripts/*.js         los scripts del proyecto (se sincronizan en los dos sentidos: ver plan.js / sync.js)
//   jsconfig.json               enseña a VS Code que son scripts de Century (solo se crea si no existe: es tuyo)
//   .levelforge/api.d.ts        la API: game, event, args (events/game-api.d.ts; se reescribe al guardar)
//   .levelforge/project.d.ts    los nombres de TU proyecto (objetos, interruptores, nodos…) para autocompletar (se reescribe)
//   .levelforge/script-owners.json  propietario único, si existe, para IntelliSense contextual
//   .levelforge/sync.json       manifiesto de la sincronización de scripts
import { isEnvironmentMaterial } from '../../../engine/runtime/render/material-resource.js'
import { fileKind } from '../project.js'
import { AUDIO_EXT } from '../../../engine/runtime/audio/config.js'
import { scriptPath, isScriptFile } from './plan.js'
import { NODE_HANDLE_TYPES, NODE_OWNER_TYPES } from '../events/node-handle-types.js'
import { authoredSceneTree, expandSceneInstances, sceneSourceId } from '../../../engine/runtime/scene/instance-tree.js'

export const FOLDER = '.levelforge'
export const JSCONFIG = {
  compilerOptions: {
    // checkJs: marca en rojo game.noExiste(), argumentos del tipo equivocado, etc. moduleDetection «force»: cada script es su propio módulo
    // (permite await al nivel superior y que dos scripts declaren la misma const sin chocar), igual que los ejecuta Century.
    checkJs: true, allowJs: true, noEmit: true, strict: false,
    target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', moduleDetection: 'force', lib: ['ES2022'],
  },
  include: ['Assets/**/*.js', `${FOLDER}/*.d.ts`],
}

const q = (s) => JSON.stringify(String(s))
const uniq = (list) => [...new Set(list.map((s) => String(s ?? '').trim()).filter((s) => s && s.length <= 80))].slice(0, 400)

/** { clave: [nombres] } de todo lo que el proyecto nombra. `scenes` = Map(sceneId → { objects }) de TODAS las escenas guardadas. */
export function projectNames(meta, scenes = new Map()) {
  const db = meta.database || {}
  const objs = [...scenes.values()].flatMap((s) => s?.objects || [])
  const names = (kind) => uniq((db[kind] || []).map((r) => r.name))
  const refs = records => uniq(records.flatMap(r => [r.name, r.id]))
  return {
    materials: refs((meta.materials || []).filter(m => !isEnvironmentMaterial(m))),
    environmentMaterials: refs((meta.materials || []).filter(isEnvironmentMaterial)),
    textures: refs((meta.assets || []).filter(a => fileKind(a.name) === 'texture')),
    models: refs((meta.assets || []).filter(a => fileKind(a.name) === 'model')),
    animations: refs(meta.animations || []),
    profiles: refs(meta.profiles || []),
    switches: uniq(db.switches || []),
    variables: uniq(db.variables || []),
    nodes: uniq(objs.map((o) => o.name)),
    events: uniq(objs.filter((o) => o.type === 'event').map((o) => o.name)),
    scenes: uniq((meta.scenes || []).map((s) => s.name)),
    prefabs: uniq((meta.prefabs || []).map(p => p.name)),
    timelines: uniq((meta.timelines || []).map((t) => t.name)),
    uis: uniq((meta.uis || []).map((u) => String(u.name).replace(/\.ui$/, ''))),
    clips: uniq((meta.assets || []).filter((a) => AUDIO_EXT.includes(String(a.ext || a.name.split('.').pop()).toLowerCase())).map((a) => a.name)),
    groups: uniq((meta.audio?.groups || []).map((g) => g.name)),
    items: names('items'), weapons: names('weapons'), armors: names('armors'), skills: names('skills'), actors: names('actors'),
    classes: names('classes'), enemies: names('enemies'), states: names('states'), quests: names('quests'), lore: names('lore'), commonEvents: names('commonEvents'),
    texts: uniq((meta.localization?.entries || []).map((e) => e.key)), languages: uniq((meta.localization?.languages || []).map((l) => l.code)),
  }
}

/** Referencias autoradas inequívocas. Los Prefabs también pueden introducir colisiones;
 * sus IDs de recurso no se anuncian como IDs de una instancia. */
export function projectNodeReferences(meta, scenes = new Map(), contextual = new Map(), stable = contextual) {
  if (!(meta.scenes || []).every(scene => Array.isArray(scenes.get(scene.id)?.objects))) return new Map()
  const ids = new Map(), names = new Map(), paths = new Map(), candidates = new Map(), scopes = []
  const add = (map, key, entry) => {
    if (!key) return
    if (!map.has(key)) map.set(key, new Set())
    map.get(key).add(entry)
  }
  for (const [scope, prefab] of [...[...scenes.values()].map(scene => [scene, false]), ...(meta.prefabs || []).map(resource => [resource, true])]) {
    const objects = scope?.objects || []
    const entries = objects.map(obj => ({ obj, prefab }))
    const parents = new Map(), siblings = new Map()
    scopes.push({ prefab, siblings })
    for (const entry of entries) {
      const { obj } = entry
      if (typeof obj.id === 'string') {
        if (parents.has(obj.id)) parents.set(obj.id, null)
        else parents.set(obj.id, entry)
        if (!prefab && !obj.sceneInstanceOwner) add(ids, obj.id, entry)
      }
      if (typeof obj.name === 'string') add(names, obj.name.toLowerCase(), entry)
      const parent = obj.parentId || null
      if (!siblings.has(parent)) siblings.set(parent, new Map())
      add(siblings.get(parent), obj.name, entry)
      add(siblings.get(parent), obj.id, entry)
    }
    // Solo las rutas absolutas canónicas, sin segmentos ambiguos ni IDs de Prefab.
    for (const entry of entries) {
      for (const field of ['name', 'id']) {
        if (prefab || (field === 'id' && entry.obj.sceneInstanceOwner)) continue
        const parts = [], visited = new Set()
        let current = entry, valid = true
        while (current) {
          const obj = current.obj, segment = obj[field], parent = obj.parentId || null
          if (visited.has(current) || typeof segment !== 'string' || !segment || segment.includes('/') || segment === '.' || segment === '..' || siblings.get(parent)?.get(segment)?.size !== 1) { valid = false; break }
          visited.add(current); parts.unshift(segment)
          current = parent ? parents.get(parent) : null
          if (parent && !current) { valid = false; break }
        }
        if (valid) add(paths, '/' + parts.join('/'), entry)
      }
      if (!prefab && !entry.obj.sceneInstanceOwner) {
        if (typeof entry.obj.id === 'string') add(candidates, entry.obj.id, entry)
        if (typeof entry.obj.name === 'string') add(candidates, entry.obj.name, entry)
      }
    }
  }
  // Los recursos Scene también pueden aparecer como raíces transitorias con el nombre del recurso.
  const dynamicRoots = new Set([...(meta.scenes || []).map(scene => scene.name), ...(meta.prefabs || []).map(prefab => prefab.objects?.[0]?.name)].filter(Boolean))
  const dynamicNames = new Set([...dynamicRoots].map(name => String(name).trim().toLowerCase()))
  const resolved = new Map()
  for (const [literal, entries] of candidates) {
    if (!literal || literal.startsWith('/')) continue
    const matches = new Set([...(ids.get(literal) || []), ...(names.get(literal.trim().toLowerCase()) || [])])
    if (entries.size !== 1 || matches.size !== 1) continue
    const entry = [...matches][0]
    if (!entry.prefab && Object.hasOwn(NODE_HANDLE_TYPES, entry.obj.type) && (entry.obj.id === literal || !dynamicNames.has(literal.trim().toLowerCase()))) resolved.set(literal, (entry.obj.id === literal ? stable : contextual).get(entry.obj) || NODE_HANDLE_TYPES[entry.obj.type])
  }
  for (const [literal, entries] of paths) {
    if (entries.size !== 1) continue
    const entry = [...entries][0], parts = literal.slice(1).split('/')
    if (parts.some(part => dynamicRoots.has(part))) continue
    // Otra escena puede resolver la misma ruta mezclando IDs y nombres. No se
    // selecciona la primera coincidencia editorial si la identidad es ambigua.
    let matches = 0, ambiguous = false
    for (const { prefab, siblings } of scopes) {
      if (prefab) continue
      let parent = null, target = null
      for (const part of parts) {
        const alternatives = siblings.get(parent)?.get(part)
        if (!alternatives?.size) { target = null; break }
        if (alternatives.size !== 1) { ambiguous = true; break }
        target = [...alternatives][0]
        parent = target.obj.id
      }
      if (target) matches++
      if (ambiguous || matches > 1) break
    }
    if (ambiguous || matches !== 1) continue
    // El recurso puede instanciarse bajo otro padre con sus nombres originales.
    if ([...(names.get(String(entry.obj.name).toLowerCase()) || [])].some(candidate => candidate.prefab)) continue
    if (Object.hasOwn(NODE_HANDLE_TYPES, entry.obj.type)) resolved.set(literal, contextual.get(entry.obj) || NODE_HANDLE_TYPES[entry.obj.type])
  }
  return resolved
}

/** Tipo de la raíz de un recurso, no el ID que tendrá una instancia. */
export function projectPrefabReferences(meta, contextual = new Map()) {
  const byRef = new Map()
  for (const prefab of meta.prefabs || []) {
    for (const key of new Set([prefab.id, prefab.name])) {
      if (typeof key !== 'string' || !key) continue
      if (!byRef.has(key)) byRef.set(key, [])
      byRef.get(key).push(prefab)
    }
  }
  const result = new Map()
  for (const [key, resources] of byRef) {
    const root = resources[0]?.objects?.[0]
    if (resources.length === 1 && root && root.parentId == null && Object.hasOwn(NODE_HANDLE_TYPES, root.type)) result.set(key, contextual.get(root) || NODE_HANDLE_TYPES[root.type])
  }
  return result
}

function overloadRows(references, signature) {
  const byType = new Map()
  for (const [reference, type] of references) {
    // Una referencia que el analizador textual no puede leer con certeza
    // conserva la firma general, también en la proyección de VS Code.
    if (/[\x00-\x1f\x7f"'`\\]/.test(reference)) continue
    if (!byType.has(type)) byType.set(type, [])
    byType.get(type).push(reference)
  }
  return [...byType].sort(([a], [b]) => a.localeCompare(b)).map(([type, refs]) => signature(refs.sort().map(q).join(' | '), type)).join('\n')
}

/** Índice de una jerarquía autorada. Una ruta ambigua no adquiere un tipo específico. */
function hierarchyIndex(objects) {
  const byId = new Map(), children = new Map(), names = new Map()
  for (const obj of objects) {
    byId.set(obj.id, byId.has(obj.id) ? null : obj)
    const parent = obj.parentId || null
    if (!children.has(parent)) children.set(parent, [])
    children.get(parent).push(obj)
    if (!names.has(parent)) names.set(parent, new Map())
    const siblings = names.get(parent)
    for (const segment of new Set([obj.id, obj.name])) {
      if (typeof segment !== 'string' || !segment || segment.includes('/') || segment === '.' || segment === '..') continue
      siblings.set(segment, siblings.has(segment) ? null : obj)
    }
  }
  return { byId, children, names }
}

/** Descendencia inequívoca por nombres o IDs canónicos; no se inventan identidades de instancias. */
function descendantReferences(index, origin, field) {
  const result = new Map(), visited = new Set([origin]), pending = [{ obj: origin, path: '' }]
  while (pending.length) {
    const { obj, path } = pending.pop()
    for (const child of index.children.get(obj.id) || []) {
      if (visited.has(child) || index.byId.get(child.id) !== child) continue
      const segment = child[field]
      if (index.names.get(obj.id)?.get(segment) !== child) continue
      visited.add(child)
      const next = path ? `${path}/${segment}` : segment
      if (Object.hasOwn(NODE_HANDLE_TYPES, child.type)) result.set(next, child)
      pending.push({ obj: child, path: next })
    }
  }
  return result
}

function explicitPaths(paths) {
  const result = new Map(paths)
  for (const [path, target] of paths) result.set(`./${path}`, target)
  return result
}

/** Proyección compartida de jerarquías. Las rutas que salen de la raíz son dinámicas. */
export function projectNodeContexts(meta, scenes = new Map()) {
  const nodes = new Map(), stable = new Map(), prefabs = new Map(), sceneRoots = new Map(), owners = new Map(), definitions = [], referenceScenes = new Map()
  const complete = (meta.scenes || []).every(scene => Array.isArray(scenes.get(scene.id)?.objects))
  if (!complete) return { nodes, stable, prefabs, sceneRoots, owners, definitions, referenceScenes }
  const associations = new Map()
  let ordinal = 0
  const define = (prefix, base, paths, parent, shared = null) => {
    const name = `${prefix}${++ordinal}`
    const definition = { name, base, paths, parent, shared }
    definitions.push(definition)
    return definition
  }
  const native = obj => Object.hasOwn(NODE_HANDLE_TYPES, obj?.type) ? NODE_HANDLE_TYPES[obj.type] : undefined
  function scopeProjection(objects, field, baseTypes = new Map()) {
    const index = hierarchyIndex(objects), types = new Map(), local = new Map(), relatives = new Map(), records = new Set(), shared = new Map(), leaves = new Map()
    const parentOf = obj => obj?.parentId ? index.byId.get(obj.parentId) : null
    const childrenOf = obj => {
      if (!local.has(obj)) local.set(obj, descendantReferences(index, obj, field))
      return local.get(obj)
    }
    // Los hermanos reutilizan una sola proyección de rutas al padre y a sus ancestros.
    const parentRoutes = parent => {
      if (!parent) return new Map()
      if (relatives.has(parent)) return relatives.get(parent)
      const paths = new Map(), visited = new Set()
      let obj = parent, prefix = '..'
      while (obj && !visited.has(obj)) {
        visited.add(obj)
        if (native(obj)) paths.set(prefix, obj)
        for (const [path, target] of childrenOf(obj)) paths.set(`${prefix}/${path}`, target)
        obj = parentOf(obj); prefix += '/..'
      }
      relatives.set(parent, paths)
      return paths
    }
    for (const obj of objects) {
      const base = baseTypes.get(obj) || native(obj)
      if (!base || index.byId.get(obj.id) !== obj) continue
      const parent = parentOf(obj), paths = childrenOf(obj)
      if (!paths.size && !native(parent)) { types.set(obj, base); continue }
      if (parent && !shared.has(parent) && parentRoutes(parent).size) shared.set(parent, define('ProjectHierarchyPaths', null, parentRoutes(parent), null))
      // Las hojas del mismo tipo y padre tienen las mismas rutas relativas.
      // Compartir su interfaz conserva la precisión sin emitir una copia por hermano.
      let definition
      if (!paths.size && parent) {
        if (!leaves.has(parent)) leaves.set(parent, new Map())
        definition = leaves.get(parent).get(base)
        if (!definition) {
          definition = define(`${native(obj)}Context`, base, paths, parent)
          leaves.get(parent).set(base, definition)
        }
      } else definition = define(`${native(obj)}Context`, base, paths, parent)
      types.set(obj, definition.name); records.add(definition)
      definition.shared = shared.get(parent)?.name || null
    }
    const translate = paths => explicitPaths(new Map([...paths].map(([path, target]) => [path, types.get(target) || native(target)])))
    for (const definition of shared.values()) definition.paths = translate(definition.paths)
    for (const definition of records) {
      definition.paths = translate(definition.paths)
      definition.parent = types.get(definition.parent) || native(definition.parent)
    }
    return { types, parentOf, paths: obj => new Map([...childrenOf(obj), ...parentRoutes(parentOf(obj))]) }
  }
  // La expansión de autoría y Play comparte el mismo resolver. Una rama incompleta
  // nunca se sustituye por materializaciones editoriales antiguas.
  for (const [id, record] of scenes) {
    const tree = authoredSceneTree(record)
    let resolved = tree
    if (tree.objects.some(sceneSourceId)) {
      try { resolved = expandSceneInstances(tree, id, scenes, () => {}) }
      catch { /* datos no válidos: conservar únicamente la autoría */ }
    }
    referenceScenes.set(id, resolved)
  }
  const scopes = [...[...referenceScenes.values()].map(record => ({ record, prefab: false })), ...(meta.prefabs || []).map(record => ({ record, prefab: true }))]
  for (const { record, prefab } of scopes) {
    const objects = (record?.objects || []).filter(obj => !obj.sceneRuntimeOnly)
    const projection = scopeProjection(objects, 'name')
    const target = prefab ? prefabs : nodes
    for (const [obj, type] of projection.types) target.set(obj, type)
    if (!prefab) for (const [obj, type] of scopeProjection(objects, 'id', projection.types).types) stable.set(obj, type)
    for (const obj of objects) {
      const ids = Array.isArray(obj.scriptIds) ? obj.scriptIds : obj.scriptId ? [obj.scriptId] : []
      if (!ids.length) continue
      const parent = projection.parentOf(obj), parentType = native(parent)
      const paths = projection.types.has(obj) ? projection.paths(obj) : new Map()
      for (const id of ids) {
        if (!associations.has(id)) associations.set(id, [])
        associations.get(id).push({ obj, paths, parentType, type: projection.types.get(obj) })
      }
    }
  }
  for (const script of meta.scripts || []) {
    if (script.execution !== 'node' || !isScriptFile(scriptPath(script))) continue
    const bound = associations.get(script.id) || []
    if (!bound.length) continue
    const first = bound[0], base = bound.every(entry => entry.obj.type === first.obj.type)
      ? NODE_OWNER_TYPES[first.obj.type] || 'NodeScriptHandle' : 'NodeScriptHandle'
    // Un único propietario puede reutilizar toda su proyección; no hereda facultades exclusivas de otros scripts.
    if (bound.length === 1 && first.type && first.type !== native(first.obj)) {
      const definition = define(`${base}Context`, base, new Map(), null, first.type)
      owners.set(scriptPath(script), definition.name)
      continue
    }
    const common = new Map()
    for (const [path, target] of first.paths) {
      if (bound.every(entry => entry.paths.get(path)?.type === target.type)) common.set(path, native(target))
    }
    const parent = first.parentType && bound.every(entry => entry.parentType === first.parentType) ? first.parentType : undefined
    if (common.size || parent) owners.set(scriptPath(script), define(`${base}Context`, base, explicitPaths(common), parent).name)
  }
  // La raíz de una instancia Scene no es un nodo autorado. La rama fuente pierde el terreno y remapea sus IDs.
  for (const scene of meta.scenes || []) {
    const record = scenes.get(scene.id)
    if (!Array.isArray(record?.objects)) continue
    const root = { id: Symbol('sceneRoot'), type: 'sceneInstance' }
    const objects = authoredSceneTree(record).objects.filter(obj => obj.type !== 'terrain')
    let scoped
    if (objects.some(sceneSourceId)) {
      // La identidad de la raíz transitoria no se publica; solo sus rutas por nombre.
      const virtualRoot = { id: '__century_context_root__', name: scene.name, type: 'sceneInstance', props: { sceneId: scene.id } }
      let expanded
      try { expanded = expandSceneInstances({ objects: [virtualRoot] }, null, scenes) }
      catch { continue }
      if (expanded.objects.some(obj => ['event', 'navigation', 'liquid', 'terrain'].includes(obj.type))) continue
      scoped = expanded.objects.slice(1).map(obj => ({ ...obj, parentId: obj.parentId === virtualRoot.id ? root.id : obj.parentId }))
    } else {
      if (objects.some(obj => ['event', 'navigation', 'liquid', 'terrain'].includes(obj.type))) continue
      scoped = objects.map(obj => ({ ...obj, parentId: obj.parentId || root.id }))
    }
    const projection = scopeProjection([root, ...scoped], 'name')
    sceneRoots.set(scene, projection.types.get(root) || 'SceneInstanceHandle')
  }
  return { nodes, stable, prefabs, sceneRoots, owners, definitions, referenceScenes }
}

function sceneReferences(meta, roots) {
  const byRef = new Map()
  for (const scene of meta.scenes || []) for (const key of new Set([scene.id, scene.name])) {
    if (typeof key !== 'string' || !key) continue
    byRef.set(key, byRef.has(key) ? null : scene)
  }
  return new Map([...byRef].filter(([, scene]) => scene && roots.has(scene)).map(([key, scene]) => [key, roots.get(scene)]))
}

/** .levelforge/project.d.ts: nombres del proyecto y sobrecargas derivadas de su autoría. */
export function projectDts(meta, scenes, contexts = projectNodeContexts(meta, scenes)) {
  const n = projectNames(meta, scenes)
  const references = projectNodeReferences(meta, contexts.referenceScenes?.size ? contexts.referenceScenes : scenes, contexts.nodes, contexts.stable)
  const absolute = new Map([...references].filter(([ref]) => ref.startsWith('/')))
  const nodeRows = overloadRows(references, (refs, type) => `    /** Referencia autorada inequívoca; puede no estar montada durante Play. */\n    node(name: ${refs}): ${type} | undefined`)
  const pathRows = overloadRows(absolute, (refs, type) => `    /** Ruta absoluta autorada; null si no existe en la escena activa. */\n    get_node(path: ${refs}): ${type} | null`)
  const prefabRows = overloadRows(projectPrefabReferences(meta, contexts.prefabs), (refs, type) => `    /** Instancia la raíz del recurso Prefab; su identidad pertenece a Play. */\n    instantiate(prefab: ${refs}, options?: { parent?: NodeLike; position?: Vec3 }): ${type}`)
  const sceneRows = overloadRows(sceneReferences(meta, contexts.sceneRoots), (refs, type) => `    /** Instancia la escena fuente con identidades nuevas. */\n    instantiate(scene: ${refs}, options?: { parent?: NodeLike; position?: Vec3 }): Promise<${type}>`)
  const contextRows = contexts.definitions.map(({ name, base, paths, parent, shared }) => {
    const local = overloadRows(paths, (refs, type) => `    /** Ruta relativa a la rama autorada; null si no está montada. */\n    get_node(path: ${refs}): ${type} | null`)
    const own = parent || local ? `{\n${parent ? `    readonly parent: ${parent} | null\n` : ''}${local}\n  }` : null
    return `  type ${name} = ${[own, shared, base].filter(Boolean).join(' & ')}`
  }).join('\n')
  const rows = Object.entries(n).filter(([, v]) => v.length).map(([k, v]) => `    ${k}: ${v.map(q).join(' | ')}`)
  return `// Generado por Century al guardar el proyecto «${String(meta.name || '').replace(/[\r\n*/]/g, ' ')}»: no lo edites.
// Sirve para que VS Code sugiera los nombres reales (game.party.gain("items", "…"), game.setSwitch("…")…).
declare namespace LF {
  interface ProjectNames {
${rows.join('\n')}
  }
  interface Game {
${nodeRows}
  }
  interface NodeHandle {
${pathRows}
  }
  interface RuntimePrefabsApi {
${prefabRows}
  }
  interface RuntimeScenesApi {
${sceneRows}
  }
${contextRows}
}
`
}

/** Tipado contextual del propietario: solo hay tipo concreto si TODAS las asociaciones guardadas coinciden.
 * El recurso JS puede estar adjunto a nodos de varias escenas y a Prefabs sin instanciar.
 * Las referencias ambiguas o sin propietario conservan el tipo genérico. */
export function scriptOwnerTypes(meta, scenes = new Map(), contexts = projectNodeContexts(meta, scenes)) {
  const owners = new Map()
  for (const scene of [...scenes.values(), ...(meta.prefabs || [])]) {
    for (const obj of scene?.objects || []) {
      const ids = Array.isArray(obj?.scriptIds) ? obj.scriptIds : obj?.scriptId ? [obj.scriptId] : []
      for (const id of ids) {
        if (!owners.has(id)) owners.set(id, new Set())
        owners.get(id).add(obj.type)
      }
    }
  }
  const resolved = {}, handles = {}, nodeScripts = []
  const complete = (meta.scenes || []).every(scene => Array.isArray(scenes.get(scene.id)?.objects))
  for (const script of meta.scripts || []) {
    const path = scriptPath(script)
    const types = owners.get(script.id)
    if (script.execution !== 'node' || !isScriptFile(path)) continue
    nodeScripts.push(path)
    if (complete && types?.size === 1) {
      const type = [...types][0]
      if (Object.hasOwn(NODE_OWNER_TYPES, type)) { resolved[path] = type; handles[path] = NODE_OWNER_TYPES[type] }
    }
  }
  return JSON.stringify({ version: 1, nodeScripts: nodeScripts.sort(), owners: Object.fromEntries(Object.entries(resolved).sort(([a],[b]) => a.localeCompare(b))), handles: Object.fromEntries(Object.entries(handles).sort(([a],[b]) => a.localeCompare(b))), contexts: Object.fromEntries([...contexts.owners].sort(([a],[b]) => a.localeCompare(b))) }, null, 2) + '\n'
}
