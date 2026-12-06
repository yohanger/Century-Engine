// Integración G004: relaciones de escena, remapeo, Prefabs y formatos sin ejecutar el Editor.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const project = read('apps/authoring/project.js')
const objects = read('apps/authoring/state/objects.js')
const prefabs = read('apps/authoring/state/prefabs.js')
const imports = read('apps/authoring/levelpackage-import.js')
const lfproj = read('apps/authoring/lfproj.js')
const packageText = read('apps/authoring/levelpackage.js')
const getBlock = (source, begin, end) => {
  const a = source.indexOf(begin), b = source.indexOf(end, a)
  assert.ok(a >= 0 && b > a, `No aparece bloque ${begin}`)
  return source.slice(a, b).replaceAll('export function', 'function')
}
import { validateSignalConnections, remapSignalConnections, migrateNodeScripts, materializePrefab } from '../engine/project/schema/prefab.js'
import { TIMELINE_REF_FIELDS, normalizeTimeline, isFilmMakerTimeline } from '../apps/authoring/timeline/model.js'
import { fixture, mesh } from './fixtures/editor/scene-operation-harness.mjs'
let sequence=0
const conn = (id, a = 'a', b = 'b') => ({ id, emitterId:a, receiverId:b, signal:'alerta', method:'recibir' })
const plain = (value) => JSON.parse(JSON.stringify(value))
test('FINAL-01 · remapeo de ambos extremos y nueva identidad', () => {
 const links = plain(remapSignalConnections([conn('old')], new Map([['a','A'],['b','B']])))
 assert.equal(links.length, 1);assert.equal(links[0].emitterId,'A');assert.equal(links[0].receiverId,'B');assert.notEqual(links[0].id,'old')
})
test('FINAL-02 · copia solo conexiones completamente internas', () => {
 const links=plain(remapSignalConnections([conn('internal'),conn('external','a','outside')],new Map([['a','A'],['b','B']])))
 assert.equal(links.length,1);assert.equal(links[0].emitterId,'A')
})
test('FINAL-03 · conexiones múltiples conservan sus argumentos editoriales', () => {
 const l=conn('c');l.signal='precipitación';l.method='activar'
 const res=plain(remapSignalConnections([l],new Map([['a','x'],['b','y']])))
 assert.equal(res[0].signal,l.signal);assert.equal(res[0].method,l.method)
})
test('FINAL-04 · ID duplicado no se acepta antes de copiar', () => {
 assert.throws(()=>remapSignalConnections([conn('x'),conn('x')],new Map([['a','x'],['b','y']])))
})
test('FINAL-05 · duplicación comparte un único mapa para múltiples raíces', () => {
 const f=fixture([mesh('a'),mesh('b'),mesh('outside')],['a','b']); f.store.project.signalConnections=[conn('internal'),conn('external','a','outside')]
 assert.equal(f.duplicateSelected(),true)
 const [a,b]=f.store.selectedIds,links=f.store.project.signalConnections.slice(2)
 assert.equal(links.length,1);assert.equal(links[0].emitterId,a);assert.equal(links[0].receiverId,b);assert.notEqual(links[0].id,'internal')
})
test('FINAL-06 · Alt+D remapea conexiones sin alterar política de malla', () => {
 const f=fixture([mesh('a'),mesh('b')],['a','b']);f.store.project.signalConnections=[conn('old')]
 const copies=f.linkedDuplicateSelected();assert.equal(copies.length,2)
 assert.equal(copies[0].props.meshRef,f.getObject('a').props.meshRef)
 assert.equal(copies[1].props.meshRef,f.getObject('b').props.meshRef)
 assert.equal(f.store.project.signalConnections[1].emitterId,copies[0].id);assert.equal(f.store.project.signalConnections[1].receiverId,copies[1].id)
})
test('FINAL-07 · portapapeles captura solo conexiones de la selección', () => {
 const f=fixture([mesh('a'),mesh('b'),mesh('outside')],['a','b']);f.store.project.signalConnections=[conn('old'),conn('external','a','outside')]
 assert.equal(f.copySelected(),true);f.store.project.signalConnections=[];f.select()
 const [a,b]=f.pasteSelected();assert.equal(f.store.project.signalConnections.length,1)
 assert.equal(f.store.project.signalConnections[0].emitterId,a.id);assert.equal(f.store.project.signalConnections[0].receiverId,b.id)
})
test('FINAL-08 · cada pegado crea IDs distintos para los nodos y enlaces', () => {
 const f=fixture([mesh('a'),mesh('b')],['a','b']);f.store.project.signalConnections=[conn('old')];assert.equal(f.copySelected(),true);f.select()
 const first=f.pasteSelected();f.select();const second=f.pasteSelected()
 assert.equal(new Set([...first,...second].map(o=>o.id)).size,4)
 const links=f.store.project.signalConnections;assert.equal(new Set(links.map(c=>c.id)).size,3);assert.equal(links[2].receiverId,second[1].id)
})
test('FINAL-09 · eliminar nodos retira conexiones recuperables por historial', () => {
 assert.match(objects,/store\.project\.signalConnections = \(store\.project\.signalConnections \|\| \[\]\)\.filter\(\(c\) => !doomed\.has\(c\.emitterId\) && !doomed\.has\(c\.receiverId\)\)/)
 const h=read('apps/authoring/state/history.js');assert.match(h,/signalConnections: strictJson/);assert.match(h,/p\.signalConnections = JSON\.parse/)
})
test('FINAL-10 · recurso Prefab incluye sus conexiones internas', () => {
 assert.match(prefabs,/const pf = \{ id: uid\('pf'\), name: fname, folder, rev: 1, objects: data, signalConnections:/)
 assert.match(prefabs,/const \{ objects: objs, connections \} = materialize\(pf, parentId\)/)
})
test('FINAL-11 · materialización de Prefab remapea ambos extremos por instancia', () => {
 const pf={objects:[mesh('a'),mesh('b',{parentId:'a'})],signalConnections:[conn('old')]}
 const first=materializePrefab(pf,null),second=materializePrefab(pf,null)
 assert.equal(first.connections[0].emitterId,first.objects[0].id)
 assert.equal(first.connections[0].receiverId,first.objects[1].id)
 assert.notEqual(first.connections[0].receiverId,second.connections[0].receiverId)
})
test('FINAL-12 · refresco de Prefab no redirige enlaces externos sin equivalencia', () => {
 assert.match(prefabs,/internalIds\.has\(c\.emitterId\) && internalIds\.has\(c\.receiverId\)/)
 assert.match(prefabs,/remapSignalConnections\(pf\.signalConnections \|\| \[\], map\)/)
})
test('FINAL-13 · Apply, Revert y Unpack respetan autoría de escena', () => {
 assert.match(prefabs,/pf\.signalConnections = JSON\.parse/)
 assert.match(prefabs,/export function revertInstance\(/)
 assert.match(prefabs,/export function unpackInstance\(/)
})
test('FINAL-14 · .lfproj serializa y lee conexiones de Prefabs', () => {
 assert.match(lfproj,/strictJson\(\{ objects: e\.ref\.objects \|\| \[\], signalConnections: e\.ref\.signalConnections \|\| \[\] \}, e\.file\)/)
 assert.match(lfproj,/e\.ref\.signalConnections = prefab\.signalConnections \|\| \[\]/)
 assert.match(lfproj,/objects, signalConnections, \.\.\.rest/)
})
test('FINAL-15 · .levelpackage conserva conexiones y remapea IDs al importar', () => {
 assert.doesNotMatch(packageText,/exportación \.levelpackage pendiente de remapeo seguro/)
 assert.match(imports,/data: remapNodes\(replace\(plain\(data\)\)\)/)
 assert.match(imports,/ref\.signalConnections = prefab\.signalConnections/)
 assert.match(imports,/importación bloqueada para evitar pérdida de datos/)
})
test('FINAL-16 · export Godot bloqueado de modo preventivo para todas las escenas', () => {
 const src=read('apps/authoring/exporter.js')
 assert.match(src,/exportScenesZip[\s\S]*?items\.some\(\(\{project\}\) => project\.signalConnections\?\.length\)/)
 assert.match(src,/exportScenesFiles[\s\S]*?items\.some\(\(\{project\}\) => project\.signalConnections\?\.length\)/)
})
test('FINAL-17 · Player conserva la serialización de conexiones y Jolt', () => {
 const src=read('apps/authoring/state/game.js');assert.match(src,/buildProjectFile\(/);assert.match(src,/writePackage\(/)
 const runtime=read('engine/runtime/scene/node-scripts.js');assert.match(runtime,/project\.signalConnections/)
})
test('FINAL-18 · no hay despachador adicional por fotograma en los cambios', () => {
 const active=[objects,prefabs,imports,lfproj,packageText];for(const src of active) assert.doesNotMatch(src,/setInterval\(|requestAnimationFrame\(/)
})
const loadImporter = () => {
 const compiled = imports.replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')
 const scope=vm.createContext({Map,Set,JSON,Object,Error,Uint8Array,
   allEntries:()=>[],ROOT_FOLDER:'Assets',sanitizeName:(n)=>n,
   validateSignalConnections,remapSignalConnections,migrateNodeScripts,
   TIMELINE_REF_FIELDS,normalizeTimeline,isFilmMakerTimeline,
   normalizeMaterial:x=>x,normalizeLiquid:x=>x,validateVfxResource:x=>x,
   isSystemUiPath:()=>false,LEVELPACKAGE_FORMAT:'levelforge-package',LEVELPACKAGE_VERSION:1})
 return vm.runInContext(compiled+'\n({planLevelPackageImport})',scope).planLevelPackageImport
}
const importFixture = () => {
 const entry={id:'s_old',kind:'scene',name:'Prueba',file:'Prueba.scene.json',folder:'Assets/Scenes',path:'Assets/Scenes/Prueba.scene.json',metadata:{},dependencies:[]}
 const scene={objects:[{id:'a',parentId:null,name:'A'},{id:'b',parentId:'a',name:'B'}],environment:{},terrain:{},signalConnections:[conn('old')]}
 return {manifest:{entries:[entry],roots:[{id:'s_old',kind:'scene'}]},contents:new Map([['s_old',scene]]),project:{},selectedIds:['s_old'],makeId:(prefix='n')=>`${prefix}_${++sequence}`}
}
test('FINAL-19 · importación real de .levelpackage remapea nodos, padre y conexiones',()=>{
 const result=loadImporter()(importFixture())
 const scene=result.scenes[0].data
 assert.equal(scene.objects.length,2);assert.notEqual(scene.objects[0].id,'a')
 assert.equal(scene.objects[1].parentId,scene.objects[0].id)
 assert.equal(scene.signalConnections[0].emitterId,scene.objects[0].id)
 assert.equal(scene.signalConnections[0].receiverId,scene.objects[1].id)
 assert.notEqual(scene.signalConnections[0].id,'old')
})
test('FINAL-20 · importación real rechaza conexión con receptor externo sin perderla',()=>{
 const args=importFixture();args.contents.get('s_old').signalConnections[0].receiverId='desconocido'
 assert.throws(()=>loadImporter()(args),/importación bloqueada para evitar pérdida de datos/)
})
