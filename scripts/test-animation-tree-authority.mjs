// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Verifica contratos de recursos, parámetros y registro de comandos de animación.
import assert from 'node:assert/strict'
import test from 'node:test'
import { blendTreeIds, mainBlendTreeId, resolveBlendTree, newBlendTree, newBlendNode, normalizeBlendTree, isBlendParameterValue, matchesBlendCondition, graphParameterValue, blendParameterDefault } from '../engine/runtime/anim/blend-tree.js'
import { COMMANDS, GROUP_ORDER } from '../engine/runtime/events/commandDefs.js'
import { EXEC_CODES } from '../engine/runtime/events/exec-commands.js'
import { G } from '../engine/runtime/events/cmd-shared.js'

test('colección ordenada, principal explícito y selección de recurso independiente', () => {
  const first = newBlendTree(), second = newBlendTree()
  const project = { blendTrees: [{ id:'a', graph:first }, { id:'b', graph:second }] }
  const node = { props:{ blendTreeIds:['b','a','b'], blendTreeId:'a' } }
  assert.deepEqual(blendTreeIds(node), ['b','a'])
  assert.equal(mainBlendTreeId(node), 'a')
  assert.equal(resolveBlendTree(project,node), first)
  assert.equal(resolveBlendTree(project,node,'b'), second)
  assert.equal(resolveBlendTree(project,node,'missing'), null)
  assert.equal(mainBlendTreeId(node),'a')
  node.props.blendTreeId = null
  assert.equal(resolveBlendTree(project,node),null)
  assert.equal(resolveBlendTree(project,node,'b'),second)
})
test('datos existentes con referencia única conservan su identidad sin reescritura', () => {
  const node = { props:{ blendTreeId:'a' } }, before = JSON.stringify(node)
  assert.deepEqual(blendTreeIds(node),['a'])
  assert.equal(mainBlendTreeId(node),'a')
  assert.equal(JSON.stringify(node),before)
})
test('trigger es booleano y su valor inicial persistido se normaliza a false', () => {
  const graph = newBlendTree()
  graph.parameters = [{id:'talk',name:'Talk',type:'trigger',default:true}]
  const [p] = normalizeBlendTree(graph).parameters
  assert.equal(p.default,false)
  assert.equal(blendParameterDefault('trigger'),false)
  assert.equal(isBlendParameterValue('trigger',true),true)
  assert.equal(isBlendParameterValue('trigger',1),false)
  assert.equal(graphParameterValue(p,{talk:true}),true)
})
test('fuente explícita pertenece al recurso y conserva escala y límites', () => {
  const graph = newBlendTree()
  const motionBinding = {source:'localVelocity',component:'x',scale:.1,min:0,max:1}
  graph.parameters = [{id:'speed',name:'Velocity',type:'number',default:0,motionBinding}]
  assert.deepEqual(normalizeBlendTree(graph).parameters[0].motionBinding,motionBinding)
})
test('condiciones tipadas de locomoción y conversación', () => {
  const condition = (speed,talking) => [{value:speed,operator:'!=',threshold:0},{value:talking,operator:'==',threshold:true}].every(c=>matchesBlendCondition(c.value,c))
  assert.equal(condition(0,false),false)
  assert.equal(condition(1,false),false)
  assert.equal(condition(0,true),false)
  assert.equal(condition(1,true),true)
  assert.equal(matchesBlendCondition(true,{operator:'==',threshold:1}),false)
})
test('catálogo completo tiene categorías y manejadores sin duplicación de códigos', () => {
  assert.deepEqual(Object.keys(COMMANDS).sort(),[...EXEC_CODES].sort())
  assert.equal(new Set(GROUP_ORDER).size,GROUP_ORDER.length)
  for (const [code,cmd] of Object.entries(COMMANDS)) assert.ok(GROUP_ORDER.includes(cmd.group),code)
  for (const code of ['setAnimationParameter','getAnimationParameter','playAnimationState','crossFadeAnimationState','setAnimationTrigger','resetAnimationTrigger','setActiveBlendTree','getActiveBlendTree','resetToMainBlendTree']) assert.equal(COMMANDS[code]?.group,G.ANIMATION,code)
})
