// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica la proyección de jerarquías y recursos y su consumo por el analizador productivo.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createTypeEngine } from '../apps/authoring/editor/types.js'
import { scriptRoots } from '../apps/authoring/editor/analysis.js'
import { projectDts, projectNodeContexts, scriptOwnerTypes, projectNames } from '../apps/authoring/vscode/files.js'
const api = readFileSync(new URL('../apps/authoring/events/game-api.d.ts', import.meta.url), 'utf8')
const meta = { scenes: [{id:'s',name:'Main'}, {id:'r',name:'Room'}], scripts:[{id:'sc',name:'owner.js',folder:'Assets/Scripts',execution:'node'}], prefabs:[{id:'pref',name:'ActorPrefab',objects:[{id:'pr',type:'group',name:'PrefabRoot'},{id:'pc',type:'characterbody3d',name:'Pawn',parentId:'pr'}]}] }
const objects = [{id:'root',type:'group',name:'Root'},{id:'actor',type:'characterbody3d',name:'Actor',parentId:'root',scriptIds:['sc']},{id:'lamp',type:'light',name:'Lamp',parentId:'actor'},{id:'camera',type:'camera',name:'Camera',parentId:'root'}]
const scenes = new Map([['s',{objects}],['r',{objects:[{id:'rc',name:'RoomCamera',type:'camera'}]}]])
function context(m=meta,s=scenes) {
  const projection=projectNodeContexts(m,s), engine=createTypeEngine(api+'\n'+projectDts(m,s,projection))
  const owners=JSON.parse(scriptOwnerTypes(m,s,projection)), roots=scriptRoots('nodeScript',owners.contexts['Assets/Scripts/owner.js'] || 'characterbody3d')
  const type=(expr,source='')=>engine.evaluate(expr,engine.contextAt(source,source.length,roots)).type
  const members=(expr,source='')=>engine.membersAfter(expr,engine.contextAt(source,source.length,roots))?.list.map(x=>x.name)||[]
  return {engine,type,members,owners}
}
test('Propietario y rutas relativas de descendientes y hermanos',()=>{
  const {type,members}=context()
  assert.match(type('node.get_node("Lamp")'),/^LightNodeHandle/)
  assert.match(type('node.get_node("../Camera")'),/^CameraHandle/)
  assert.match(type('node.parent'),/^GroupHandle/)
  assert.ok(members('node').includes('expose'))
  assert.ok(!members('node.get_node("Lamp")').includes('expose'))
})
test('ID autorado y referencia contextual de nombre',()=>{
  const {type}=context()
  assert.match(type('game.node("actor").get_node("lamp")'),/^LightNodeHandle/)
  assert.match(type('game.node("Actor").get_node("Lamp")'),/^LightNodeHandle/)
  assert.match(type('game.node("Actor").get_node("lamp")'),/^NodeHandle/)
})
test('Prefab y escena instanciados resuelven nombres, no IDs de recurso',()=>{
  const {type}=context()
  assert.match(type('game.prefabs.instantiate("ActorPrefab").get_node("Pawn")'),/^CharacterBody3DHandle/)
  assert.match(type('game.prefabs.instantiate("ActorPrefab").get_node("pc")'),/^NodeHandle/)
  assert.match(type('(await game.scenes.instantiate("Room")).get_node("RoomCamera")'),/^CameraHandle/)
})
test('Constante literal, referencia variable y ámbito cerrado',()=>{
  const {type}=context()
  assert.match(type('game.node(ref)','const ref = "Actor";'),/^CharacterBody3DHandle/)
  assert.match(type('game.node(ref)','let ref = "Actor";'),/^NodeHandle/)
  assert.match(type('game.node(ref)','{ const ref = "Actor"; }'),/^NodeHandle/)
})
test('Unión incompatible: no sugiere velocidad propia de CharacterBody3D',()=>{
  const {engine}=context()
  const members=engine.shape('CharacterBody3DHandle | LightNodeHandle').members
  assert.ok(members.has('position'))
  assert.ok(!members.has('velocity'))
})
test('Duplicado, eliminación y cambio de tipo invalidan especialización',()=>{
  const duplicate=new Map(scenes); duplicate.set('s',{objects:[...objects,{id:'other',type:'camera',name:'Lamp',parentId:'actor'}]})
  assert.match(context(meta,duplicate).type('node.get_node("Lamp")'),/^NodeHandle/)
  const changed=new Map(scenes); changed.set('s',{objects:objects.map(o=>o.id==='lamp'?{...o,type:'camera'}:o)})
  assert.match(context(meta,changed).type('node.get_node("Lamp")'),/^CameraHandle/)
  changed.set('s',{objects:objects.filter(o=>o.id!=='lamp')})
  assert.match(context(meta,changed).type('node.get_node("Lamp")'),/^NodeHandle/)
})
test('Escenas anidadas comparten el resolver productivo y no publican IDs originales',()=>{
  const m={scenes:[{id:'main',name:'Main'},{id:'room',name:'Room'},{id:'furn',name:'Furniture'}],scripts:[]}
  const s=new Map([['main',{objects:[{id:'house',name:'House',type:'sceneInstance',props:{sceneId:'room'},parentId:null}]}],['room',{objects:[{id:'items',name:'Items',type:'sceneInstance',props:{sceneId:'furn'},parentId:null}]}],['furn',{objects:[{id:'lamp',name:'Lamp',type:'light',parentId:null}]}]])
  const {type}=context(m,s)
  assert.match(type('game.node("house").get_node("Items/Lamp")'),/^LightNodeHandle/)
  assert.match(type('(await game.scenes.instantiate("Room")).get_node("Items/Lamp")'),/^LightNodeHandle/)
  assert.match(type('(await game.scenes.instantiate("Room")).get_node("lamp")'),/^NodeHandle/)
})

test('Argumentos tipados y recursos de material separan contexto y compatibilidad',()=>{
 const m={...meta,materials:[{id:'m',name:'Stone.material',mat:{shader:'builtin:standard'}},{id:'sky',name:'Sky.material',mat:{shader:'builtin:skybox'}}]}
 const {engine}=context(m), roots=scriptRoots('nodeScript','skyMap'), names=projectNames(m,scenes)
 const code='game.node(', ctx=engine.contextAt(code,code.length,roots), cc=engine.callContext(code,code.length)
 assert.ok(cc); assert.ok(engine.expectedArgument(cc,ctx).includes('NodeLike'))
 assert.ok(engine.acceptsArgument('SkyMapHandle','NodeLike'));assert.ok(!engine.acceptsArgument('boolean','NodeLike'))
 assert.ok(engine.stringChoices('game.node','',0,ctx,names).some(x=>x.label==='Actor'))
 const sky=engine.stringChoices('node.setMaterial','',0,ctx,names).map(x=>x.label)
 assert.ok(sky.includes('Sky.material'));assert.ok(!sky.includes('Stone.material'))
 assert.ok(engine.membersAfter('node',ctx).list.some(x=>x.name==='setMaterial'))
})
