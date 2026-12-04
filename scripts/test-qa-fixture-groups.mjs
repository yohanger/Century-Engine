// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica la ejecución aislada, el registro de fallos y las dependencias de los grupos funcionales.
import test from 'node:test'
import assert from 'node:assert/strict'
import { runFixtureGroup } from './qa-fixture-groups.mjs'

const run = (overrides = {}) => {
  const records = []
  return runFixtureGroup({ label: 'grupo', expected: ['a', 'b'], setup: async () => ({}),
    exercise: async (_, check) => { check('a', true); check('b', true) }, cleanup: async () => {},
    report: record => records.push(record), ...overrides }).then(result => ({ result, records }))
}
test('Conserva las comprobaciones planificadas que sí se ejecutaron', async () => {
  const {result, records} = await run()
  assert.deepEqual(result, {failed:false, unsafe:false})
  assert.deepEqual(records.map(c=>c.status), ['PASS','PASS'])
})
test('Fallo funcional bloquea solo los pasos dependientes y libera antes del grupo siguiente', async () => {
  let disposed = false
  const {result, records} = await run({exercise:async (_, check)=>check('a', false), cleanup:async ()=>{disposed=true}})
  assert.deepEqual(result,{failed:true,unsafe:false}); assert.equal(disposed,true)
  assert.deepEqual(records.map(c=>[c.name,c.status]),[['a','FAIL'],['b','BLOCKED']])
  assert.equal((await run()).result.failed,false)
})
test('Excepción de una condición esperada registra su diagnóstico, no un PASS', async () => {
  const {records} = await run({exercise:async (_, check)=>{check('a',true);throw Error('salto físico')}})
  assert.deepEqual(records.map(c=>c.status), ['PASS','FAIL']);assert.match(records[1].details.error,/salto físico/)
})
test('Fallo de preparación bloquea sus comprobaciones y conserva la excepción', async () => {
  const {records} = await run({setup:async()=>{throw Error('Jolt')}})
  assert.deepEqual(records.map(c=>c.status), ['FAIL','BLOCKED','BLOCKED']);assert.match(records[0].details.error,/Jolt/)
})
test('Liberación no confirmada impide iniciar otro mundo', async () => {
  const {result,records} = await run({cleanup:async()=>{throw Error('cleanup')}})
  assert.equal(result.unsafe,true);assert.equal(records.at(-1).status,'FAIL')
  const next=await run({blocked:'Liberación anterior no confirmada',setup:async()=>assert.fail('no iniciar')})
  assert.deepEqual(next.records.map(c=>c.status),['BLOCKED','BLOCKED'])
})
test('El plan no admite omitir ni reemplazar una comprobación', async () => {
  const omitted=await run({exercise:async(_,check)=>check('a',true)})
  assert.equal(omitted.result.failed,true);assert.equal(omitted.records.at(-1).status,'FAIL')
  const wrong=await run({exercise:async(_,check)=>check('otra',true)})
  assert.equal(wrong.result.failed,true);assert.match(wrong.records[0].details.error,/fuera del plan/)
})
