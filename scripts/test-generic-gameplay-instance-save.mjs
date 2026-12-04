// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica identidades y estado de instancias mediante el guardado productivo y fronteras explícitas del mundo físico.
import test from 'node:test'
import assert from 'node:assert/strict'
import { saveMethods } from '../engine/runtime/events/play-saves.js'

const v = values => ({ values: [...values], toArray() { return [...this.values] }, fromArray(a) { this.values = [...a] } })
function fixture() {
  const root = { id: 'root', type: 'node3d', prefabId: 'prefab', prefabRev: 1, parentId: null }
  const body = { id: 'body', type: 'rigidbody3d', parentId: 'root' }
  const node = (pos, parent = null) => ({ position: v(pos), quaternion: v([0,0,0,1]), scale: v([1,1,1]), parent, updateWorldMatrix() {} })
  const rootNode = node([2,3,4]), bodyNode = node([1,2,3],rootNode)
  rootNode.scale.fromArray([2,3,4]); bodyNode.scale.fromArray([.5,.5,.5])
  const owner = { scene: 'level', rootId: root.id, objects: [root, body], ids: new Set([root.id, body.id]) }
  const calls = [], rigid = {}
  const project = { activeSceneId: 'level', scenes: [{id:'level'},{id:'source'}], prefabs: [
    { id:'prefab',rev:1,objects:[{id:'source-root',type:'node3d'},{id:'source-body',type:'rigidbody3d'}] },
  ], objects: [root,body,{id:'author',type:'node3d'}] }
  const play = { project, ed: { nodes: new Map([[root.id,rootNode],[body.id,bodyNode]]) },
    _runtimePrefabInstances: new Map([[root.id,owner]]), _runtimeSceneInstances: new Map(),
    phys: { rigidNodes: new Map([[bodyNode,rigid]]), bodies: {
      velocityOf: () => [2,0,1], angularVelocityOf: () => [0,1,0],
      setVelocity(item,value) { calls.push(['velocity',item,[...value]]) },
      setAngularVelocity(item,value) { calls.push(['angular',item,[...value]]) },
    }, syncNode(n) { calls.push(['sync',n]) } },
    _prefabDestroy(id) { calls.push(['destroy',id]);this._runtimePrefabInstances.delete(id) },
    _prefabInstantiate(id,opts,apply,ids) { calls.push(['instantiate',id,opts,ids]);apply();calls.push(['ready']) },
  }
  Object.assign(play,saveMethods)
  return {play,rootNode,bodyNode,rigid,calls}
}

test('Captura una instancia de Prefab sin personaje ni identidad global', () => {
  const {play} = fixture()
  const saved = play._captureInstanceSnapshots()
  assert.deepEqual(saved, [{kind:'prefab',source:'prefab',rootId:'root',parentId:null,revision:1,nodes:[
    {id:'root',type:'node3d',position:[2,3,4],quaternion:[0,0,0,1],scale:[2,3,4]},
    {id:'body',type:'rigidbody3d',position:[1,2,3],quaternion:[0,0,0,1],scale:[.5,.5,.5],velocity:[2,0,1],angularVelocity:[0,1,0]},
  ]}])
  assert.equal(play._validateInstanceSnapshots(saved,'level'),saved)
})
test('La validación rechaza IDs duplicados, colisiones autorales, revisión y datos físicos inválidos', () => {
  const {play} = fixture()
  const snapshot = () => play._captureInstanceSnapshots()
  const dup = snapshot(); dup.push(structuredClone(dup[0])); assert.throws(()=>play._validateInstanceSnapshots(dup,'level'),/identidad/)
  const clash = snapshot(); clash[0].nodes[1].id='author'; assert.throws(()=>play._validateInstanceSnapshots(clash,'level'),/autoral/)
  const rev = snapshot(); rev[0].revision=2; assert.throws(()=>play._validateInstanceSnapshots(rev,'level'),/modificado/)
  const bad = snapshot(); bad[0].nodes[1].velocity=[NaN,0,0]; assert.throws(()=>play._validateInstanceSnapshots(bad,'level'),/inválidos/)
  const invalidScale = snapshot(); invalidScale[0].nodes[0].scale=[1,NaN,1]; assert.throws(()=>play._validateInstanceSnapshots(invalidScale,'level'),/inválidos/)
  const badParent = snapshot(); badParent[0].parentId='missing'; assert.throws(()=>play._validateInstanceSnapshots(badParent,'level'),/padre/)
})
test('Restaura transformaciones y velocidades antes de ready conservando IDs', async () => {
  const {play,rootNode,bodyNode,rigid,calls} = fixture()
  const snapshot = play._captureInstanceSnapshots()
  rootNode.position.fromArray([0,0,0]);bodyNode.position.fromArray([0,0,0]);rootNode.scale.fromArray([1,1,1]);bodyNode.scale.fromArray([1,1,1])
  await play._restoreInstanceSnapshots(play._validateInstanceSnapshots(snapshot,'level'))
  assert.deepEqual(rootNode.position.values,[2,3,4]);assert.deepEqual(bodyNode.position.values,[1,2,3])
  assert.deepEqual(rootNode.scale.values,[2,3,4]);assert.deepEqual(bodyNode.scale.values,[.5,.5,.5])
  assert.deepEqual(calls,[['destroy','root'],['instantiate','prefab',{},['root','body']],['sync',rootNode],['velocity',rigid,[2,0,1]],['angular',rigid,[0,1,0]],['ready']])
})
test('Un estado incompatible se rechaza antes de escribir las transformaciones', () => {
  const {play,rootNode,calls} = fixture()
  const nodes = play._captureInstanceSnapshots()[0].nodes
  nodes[0].position=[9,9,9];nodes[1].type='characterbody3d'
  assert.throws(()=>play._applyInstanceNodeStates(nodes),/incompatible/)
  assert.deepEqual(rootNode.position.values,[2,3,4]);assert.deepEqual(calls,[])
})
test('Si una segunda instancia no se restaura, se desmontan las altas anteriores', async () => {
  const {play,calls} = fixture()
  const first=play._captureInstanceSnapshots()[0]
  const second={...first,rootId:'second',nodes:first.nodes.map((n,i)=>({...n,id:i?'second-body':'second'}))}
  const real = play._prefabInstantiate.bind(play)
  play._prefabInstantiate=(source,opts,apply,ids)=>{if(ids[0]==='second')throw new Error('fallo de frontera');return real(source,opts,apply,ids)}
  await assert.rejects(play._restoreInstanceSnapshots([first,second]),/fallo de frontera/)
  assert.deepEqual(calls.filter(x=>x[0]==='destroy'),[['destroy','root'],['destroy','root']])
})


test('Una escena instanciada conserva escala y aplica su estado antes de ready', async () => {
  const {play,rootNode,calls} = fixture()
  const owner = play._runtimePrefabInstances.get('root')
  owner.objects[0].props = { sceneId: 'source' }
  play._runtimePrefabInstances.clear()
  play._runtimeSceneInstances.set('root', owner)
  play._sceneDestroy = id => { play._runtimeSceneInstances.delete(id) }
  play._sceneInstantiate = async (source, options, restore) => {
    assert.equal(source, 'source'); assert.equal(restore.rootId, 'root')
    restore.afterPhysics(); calls.push(['ready'])
  }
  const saved = play._captureInstanceSnapshots()
  assert.equal(saved[0].kind, 'scene')
  assert.deepEqual(saved[0].nodes[0].scale, [2,3,4])
  rootNode.scale.fromArray([1,1,1])
  await play._restoreInstanceSnapshots(play._validateInstanceSnapshots(saved,'level'))
  assert.deepEqual(rootNode.scale.values,[2,3,4]); assert.deepEqual(calls.at(-1),['ready'])
})

test('La transformación de un objeto sostenido no se duplica en el estado de instancia', () => {
  const {play} = fixture()
  play._rigForObject = id => id === 'body' ? { vm: { held: new Map([[id, {}]]) } } : undefined
  const state = play._captureInstanceSnapshots()[0].nodes[1]
  assert.equal(state.id,'body')
  for (const key of ['position','quaternion','scale']) assert.equal(Object.hasOwn(state,key),false)
})

test('La escala visual y la escala de raíz son transformaciones independientes al guardar y restaurar', () => {
  const {play,rootNode,bodyNode} = fixture()
  rootNode.userData = { visual: {scale: v([1,1,1])} }
  bodyNode.userData = { visual: {scale: v([3,4,5])} }
  const states = play._captureInstanceSnapshots()[0].nodes
  assert.deepEqual(states[1].scale, [.5,.5,.5])
  assert.deepEqual(states[1].visualScale, [3,4,5])
  const invalid = structuredClone(states)
  invalid[1].visualScale = [1, Infinity, 1]
  assert.throws(() => play._validateInstanceSnapshots([{...play._captureInstanceSnapshots()[0],nodes:invalid}],'level'),/inválidos/)
  rootNode.scale.fromArray([1,1,1]); bodyNode.scale.fromArray([1,1,1]); bodyNode.userData.visual.scale.fromArray([1,1,1])
  play._applyInstanceNodeStates(states)
  assert.deepEqual(rootNode.scale.values,[2,3,4])
  assert.deepEqual(bodyNode.scale.values,[.5,.5,.5])
  assert.deepEqual(bodyNode.userData.visual.scale.values,[3,4,5])
})
