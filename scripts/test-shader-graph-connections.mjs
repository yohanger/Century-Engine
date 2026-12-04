// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica la compatibilidad de conexiones con las etapas y los tipos del compilador de grafos.
import test from 'node:test'
import assert from 'node:assert/strict'
import { newNode, newGraph, canConnectGraph, compatiblePortTypes, compileGraph } from '../engine/shared/shader-graph/compile.js'
const n = (type,id) => newNode(type,0,0,{id})
test('Los puertos numéricos permiten las conversiones del compilador y rechazan tipos ajenos', () => {
  assert.ok(compatiblePortTypes('vec3','float'));assert.ok(compatiblePortTypes('vec4','T'))
  assert.equal(compatiblePortTypes('tex','float'),false)
  const g = newGraph();const f=n('float','f');g.nodes.push(f)
  const out=g.nodes.find(n=>n.type==='surface')
  assert.ok(canConnectGraph(g,[f.id,'out'],[out.id,'albedo']))
  g.edges=[{id:'e',from:[f.id,'out'],to:[out.id,'albedo']}]
  assert.deepEqual(compileGraph(g).errors,[])
  assert.equal(canConnectGraph(g,[f.id,'invalid'],[out.id,'albedo']),false)
})
test('Los ciclos se rechazan sin eliminar una conexión existente', () => {
  const a=n('add','a'),b=n('add','b'),c=n('add','c'),g={target:'material',nodes:[a,b,c],edges:[{id:'one',from:['a','out'],to:['b','a']},{id:'two',from:['b','out'],to:['c','a']}]}
  const original=structuredClone(g)
  assert.equal(canConnectGraph(g,['c','out'],['a','a']),false)
  assert.equal(canConnectGraph(g,['a','out'],['a','b']),false)
  assert.equal(canConnectGraph(g,['c','out'],['a','a'],'two'),true)
  assert.deepEqual(g,original)
})
test('El origen fragmentario no se puede conectar a Vertex Output directa o transitivamente', () => {
  const g={target:'material',nodes:[n('vertex','v'),n('texture','t'),n('add','a')],edges:[]}
  const vertexPort = 'offset'
  assert.equal(canConnectGraph(g,['t','rgb'],['v',vertexPort]),false)
  assert.equal(canConnectGraph(g,['a','out'],['v',vertexPort]),true)
  g.edges=[{id:'ea',from:['t','rgb'],to:['a','a']}]
  assert.equal(canConnectGraph(g,['a','out'],['v',vertexPort]),false)
})
test('Un nodo de superficie no puede introducirse en el grafo de postprocesado', () => {
  const g=newGraph('post'),t=n('texture','t');g.nodes.push(t)
  const master=g.nodes.find(n=>n.type==='postOutput')
  assert.equal(canConnectGraph(g,['t','rgb'],[master.id,'color']),false)
})
