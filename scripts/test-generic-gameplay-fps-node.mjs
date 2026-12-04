// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica los scripts de First Person con entrada real y fronteras explícitas de cámara y física.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createFirstPersonResources } from '../apps/authoring/templates/fps-player.js'
import { analyzeScriptEditables, editableValuesForNode } from '../engine/runtime/scene/script-editables.js'
import { compileScript } from '../engine/runtime/host.js'
import { InputState } from '../engine/runtime/input/inputmap.js'
import { inputMethods } from '../engine/runtime/events/play-input.js'
import { NodeScriptRuntime } from '../engine/runtime/scene/node-scripts.js'
import { Game } from '../engine/runtime/events/interpreter.js'

let serial = 0
const { scripts } = createFirstPersonResources({uid:()=>String(++serial),makeObject:(type,kind,o)=>({type,kind,...o})})
function compile(resource,game,node,fields={}) {
  const parsed=analyzeScriptEditables(resource.code)
  assert.deepEqual(parsed.diagnostics,[])
  const properties={scriptProperties:{[resource.id]:fields}}
  return compileScript(['game','node','__centuryEditableValues'], parsed.source+'\nreturn {_ready,_process,_physics_process:typeof _physics_process===\'function\'?_physics_process:null,_exit_tree:typeof _exit_tree===\'function\'?_exit_tree:null}') (console)(game,node,editableValuesForNode(properties,resource.id,parsed.fields))
}
function setup(id='body') {
  const input = new InputState()
  const capture=[], calls=[], motion=[], shapes=[], emitted=[]
  const p={input,on:true,_referenceSession:1,_controlMode:()=> 'free',_setPointerLock:(on,owner)=>capture.push([on,owner])}
  const camera={id:id+'-camera',type:'camera',is_valid:()=>true,position:[0,1.65,0],rotation:[0,0,0],worldPosition:[0,1.65,0],worldForward:[0,0,-1]}
  const node={id,rotation:[0,0,0],velocity:[0,0,0],ground:'stable',onFloor:true,get_node:name=>name==='VistaFPS'?camera:null,configureMotion:patch=>motion.push(patch),resizeCapsule:(r,h)=>{shapes.push([r,h]);return true}}
  const interaction = { viewModel: { heldIn: () => [], held: [] }, heldObject: () => undefined, interact: () => false, close() {} }
  const game={interaction:{open:()=>interaction},input:inputMethods._inputApi.call(p),level:{canRun:true,canJump:true,canCrouch:true,speedScale:1,gravityScale:1},camera:{active:{kind:'camera3d',id:camera.id}},emit:(...args)=>emitted.push(args),raycast:(...args)=>{calls.push(args);return {kind:'solid',node:{is_valid:()=>true,is_in_group:g=>g==='interactable',call:(...args)=>calls.push(args)}}}}
  const tick=(code,v=1)=>{input.set(code,v);input.step()}
  return {input,camera,node,game,p,capture,calls,motion,shapes,emitted,tick}
}
test('Los tres recursos se compilan con el analizador de directivas real y no consultan game.player',()=>{
 const x=setup();for(const resource of scripts){assert.doesNotMatch(resource.code,/game\.player\b/);compile(resource,x.game,x.node)._ready()}
})
test('La locomoción usa configuración propia, entrada y reglas sin jugador ni GameManager',()=>{
 const x=setup();const s=compile(scripts[0],x.game,x.node,{walk:3,run:6});s._ready();assert.equal(x.motion.length,1);assert.deepEqual(x.shapes,[[.32,1.8]])
 x.tick('KeyW');x.game.level.canRun=false;for(let i=0;i<180;i++)s._physics_process(1/60);assert.ok(Math.abs(x.node.velocity[2]+3)<1e-6)
 x.tick('ShiftLeft');x.game.level.canRun=true;x.game.level.speedScale=2;for(let i=0;i<180;i++)s._physics_process(1/60);assert.ok(Math.abs(x.node.velocity[2]+12)<1e-6)
 x.game.level.canJump=false;x.tick('Space');s._process(0);s._physics_process(1/60);assert.equal(x.node.velocity[1],0)
 x.tick('Space',0);s._process(0);x.game.level.canJump=true;x.tick('Space');s._process(0);s._physics_process(1/60);assert.ok(x.node.velocity[1]>0)
})
test('Una instancia que no posee la cámara activa no escribe velocidad de otra entidad',()=>{
 const a=setup('a'),b=setup('b');const sa=compile(scripts[0],a.game,a.node,{walk:2}),sb=compile(scripts[0],b.game,b.node,{walk:8});sa._ready();sb._ready();b.game.camera.active=a.game.camera.active
 a.tick('KeyW');b.tick('KeyW');for(let i=0;i<180;i++){sa._physics_process(1/60);sb._physics_process(1/60)}
 assert.ok(Math.abs(a.node.velocity[2]+2)<1e-6);assert.deepEqual(b.node.velocity,[0,0,0])
})
test('Agacharse conserva cápsula anterior ante rechazo y respeta reglas de GameMode',()=>{
 const x=setup();const s=compile(scripts[0],x.game,x.node);s._ready();x.game.level.canCrouch=false;x.tick('ControlLeft');s._process(0);s._physics_process(1/60);assert.equal(x.shapes.length,1)
 x.game.level.canCrouch=true;let blocked=true;x.node.resizeCapsule=(r,h)=>{x.shapes.push([r,h]);return !blocked};s._process(0);s._physics_process(1/60);assert.equal(x.emitted.length,0)
 blocked=false;for(let i=0;i<10;i++)s._physics_process(1/60);assert.equal(x.emitted[0][1].on,true);for(let i=0;i<100;i++)s._process(1/60);assert.ok(x.camera.position[1]<1.2)
 x.tick('ControlLeft',0);s._process(0);s._physics_process(1/60);assert.equal(x.emitted.at(-1)[1].on,false)
})
test('Altura explícita y posición manual se conservan al agacharse y levantarse',()=>{
 for(const [authored,configured,expected] of [[1.65,1.55,1.55],[.527,1.65,.527]]){
  const x=setup();x.camera.position[1]=authored
  const s=compile(scripts[0],x.game,x.node,{eyeHeight:configured});s._ready()
  assert.equal(x.camera.position[1],expected)
  x.tick('ControlLeft');s._process(0);s._physics_process(1/60)
  for(let i=0;i<100;i++)s._process(1/60)
  assert.ok(x.camera.position[1]<expected)
  x.tick('ControlLeft',0);s._process(0);s._physics_process(1/60)
  for(let i=0;i<100;i++)s._process(1/60)
  assert.ok(Math.abs(x.camera.position[1]-expected)<.001)
 }
})
test('La cámara usa ejes analógicos reales y libera captura al cambiar de vista',()=>{
 const x=setup();const s=compile(scripts[1],x.game,x.node);s._ready();x.input.set('PadRX+',.8);x.input.step();assert.equal(x.game.input.strength('PadRX+'),.8);s._process(.02);assert.ok(x.node.rotation[1]<0);assert.equal(x.capture[0][0],true)
 const rotation=x.node.rotation.slice();x.game.camera.active={kind:'camera3d',id:'external'};s._process(.02);assert.deepEqual(x.node.rotation,rotation);assert.equal(x.capture.at(-1)[0],false)
})
test('La interacción envía la identidad del nodo mediante el raycast público',()=>{
 const x=setup();const s=compile(scripts[2],x.game,x.node);s._ready();x.tick('KeyE');s._process(0);assert.deepEqual(x.calls[0],[x.camera.worldPosition,x.camera.worldForward,3,{ignore:x.node}]);assert.deepEqual(x.calls[1],['interact',x.node.id])
})
test('Cada script posee su solicitud de captura y la libera exactamente una vez',()=>{
 const x=setup();const runtime=new NodeScriptRuntime({...x.p,game:{api:x.game}})
 const slot=()=>({active:true,exiting:false,subscriptions:new Set(),console})
 const a=slot(),b=slot(),sa=runtime._scopedGame(a),sb=runtime._scopedGame(b)
 sa.input.setPointerLock(true);sb.input.setPointerLock(true);sa.input.setPointerLock(true)
 assert.equal(x.capture.length,2);assert.notEqual(x.capture[0][1],x.capture[1][1]);sa.input.setPointerLock(false);assert.equal(a.subscriptions.size,0)
 for(const off of b.subscriptions)off();assert.deepEqual(x.capture.map(c=>c[0]),[true,true,false,false]);assert.equal(x.capture[0][1],x.capture[2][1]);assert.equal(x.capture[1][1],x.capture[3][1])
})

test('El sondeo de mando publica entrada sin escribir la orientación de ningún nodo', () => {
  const input = new InputState()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    getGamepads: () => [{ connected: true, buttons: [], axes: [0, 0, .8, -.4] }],
  } })
  try {
    const play = { input, state: { focus: true }, ui: { modalOpen: false }, paused: false,
      _inCapture: null, _inWait: [], _nativePlayerId: 'legacy',
      get yaw() { throw new Error('La entrada no posee la orientación') },
      get pitch() { throw new Error('La entrada no posee la orientación') },
      _controlMode: () => 'free', g: { sensitivity: 1 },
      _nativePitchCamera: () => ({ id: 'camera' }), _cameraActive: {kind:'camera3d', id:'camera'},
    }
    inputMethods._inputFrame.call(play, .016)
    assert.equal(input.anyStrength('PadRX+'), .8)
    assert.equal(input.anyStrength('PadRY-'), .4)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'navigator', previous)
    else delete globalThis.navigator
  }
})


test('El Prefab publica crouch con identidad por el intérprete real sin liberar eventos internos', async () => {
  const x = setup(), delivered = [], pages = [], pending = []
  const game = new Game({ host: { signalEvents: (name, data) => pages.push([name, data]) } })
  game.api.on('crouch', data => delivered.push(data))
  x.game.emit = (name, data) => { const result = game.api.emit(name, data); pending.push(result); return result }
  const script = compile(scripts[0], x.game, x.node)
  script._ready()
  const waiting = game.api.waitFor('crouch')
  x.tick('ControlLeft'); script._process(0); script._physics_process(1/60)
  await Promise.all(pending)
  assert.deepEqual(await waiting, { on: true, nodeId: x.node.id })
  x.tick('ControlLeft', 0); script._process(0); script._physics_process(1/60)
  await Promise.all(pending)
  const expected = [{ on: true, nodeId: x.node.id }, { on: false, nodeId: x.node.id }]
  assert.deepEqual(delivered, expected)
  assert.deepEqual(pages, expected.map(data => ['crouch', data]))
  await assert.rejects(game.api.emit('drop', {}), /evento interno/)
  await assert.rejects(game.api.emit('update', {}), /evento interno/)
})

for (const [label, configure, tokens, expectInteraction, expectJump] of [
  ['Space compartido', () => {}, ['Space'], false, true],
  ['binding compartido reasignado', x => {
    x.input.map.actions.find(a => a.name === 'jump').bindings = ['KeyJ']
    x.input.map.actions.find(a => a.name === 'interact').bindings = ['KeyJ', 'KeyE']
    x.input.setMap(x.input.map)
  }, ['KeyJ'], false, true],
  ['interacción independiente', () => {}, ['KeyE'], true, false],
  ['dos entradas independientes', () => {}, ['Space', 'KeyE'], true, false],
  ['salto no permitido', x => { x.game.level.canJump = false }, ['Space'], true, false],
]) test(`Los scripts FPS resuelven ${label} sin bloquear el salto por un binding compartido`, () => {
  const x = setup()
  let interactions = 0
  let mode = 'free'
  x.p._controlMode = () => mode
  const open = x.game.interaction.open
  x.game.interaction.open = () => ({ ...open(), interact: () => { interactions++; mode = 'locked'; return true } })
  configure(x)
  const locomotion = compile(scripts[0], x.game, x.node)
  const interaction = compile(scripts[2], x.game, x.node)
  locomotion._ready(); interaction._ready()
  for (const token of tokens) x.input.set(token, 1)
  x.input.step()
  // El ciclo productivo ejecuta _process de todos los scripts antes de _physics_process.
  locomotion._process(0); interaction._process(0); locomotion._physics_process(1/60)
  assert.equal(interactions, expectInteraction ? 1 : 0)
  assert.equal(x.node.velocity[1] > 1, expectJump)
})
