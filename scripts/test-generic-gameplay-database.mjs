// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica la independencia de los datos y las políticas de guardado respecto al personaje.
import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyDatabase, defaultDatabase, normalizeDatabase, SYSTEM_PARAMS } from '../engine/runtime/database/schema.js'
import { Game } from '../engine/runtime/events/interpreter.js'
import { MemoryStorage } from '../engine/runtime/events/saves.js'

test('Los parámetros de guardado pertenecen al sistema y no a un personaje',()=>{
 const db=emptyDatabase();db.system.saveSlots=7;db.system.saveUi='save-menu';db.system.autosaveScene=true
 const game=new Game({database:db})
 assert.equal(game.db.player,undefined);assert.equal(game.api.save.slots,7)
 for(const key of ['saveSlots','saveUi','autosaveScene']){
  assert.ok(SYSTEM_PARAMS.some(p=>p.key===key))
  assert.equal(game.db.system[key],db.system[key])
 }
})
test('Normalización conserva ajustes autorales anteriores sin duplicar autoridad',()=>{
 const db=defaultDatabase();const fields={saveSlots:13,saveUi:'old-menu',autosaveScene:true}
 for(const key of Object.keys(fields))delete db.system[key]
 db.player = { ...fields }
 const result=normalizeDatabase(db)
 for(const [key,value] of Object.entries(fields)){
  assert.equal(result.system[key],value);assert.equal(result.legacyGameplay.player[key],value)
 }
 db.system.saveSlots=3;assert.equal(normalizeDatabase(db).system.saveSlots,3)
 assert.equal(normalizeDatabase(db).player,undefined)
})
test('Sesiones independientes no comparten registros ni arrays de autoría',()=>{
 const db=emptyDatabase();db.items=[{id:1,name:'Llave',data:{tags:['door']}}];db.variables=['contador']
 const a=new Game({database:db}),b=new Game({database:db})
 a.api.db.items[0].data.tags.push('changed');a.api.db.variables.push('local');a.api.db.items[0].name='Otra'
 assert.deepEqual(b.api.db.items[0].data.tags,['door']);assert.deepEqual(db.items[0].data.tags,['door'])
 assert.equal(b.api.db.items[0].name,'Llave');assert.deepEqual(db.variables,['contador'])
})
test('Guardado lógico y restauración sin jugador usan las ranuras de Sistema',async()=>{
 const db=emptyDatabase();db.system.saveSlots=2;const game=new Game({database:db})
 game.state.count=4;assert.equal(await game.api.save.save(2),true)
 game.state.count=9;assert.equal(await game.api.save.load(2),true);assert.equal(game.state.count,4)
 await assert.rejects(game.api.save.save(3),/Ranura/)
 assert.equal(await game.api.save.autosave(),true);assert.equal(game.api.save.exists(0),true)
 assert.equal(game.db.player,undefined)
})

test('Una carga fallida repone el mundo anterior y conserva la identidad de game.state', async () => {
  const world = { scene: 'current', position: [1, 2, 3] }
  const loadError = new Error('Cuerpo físico de la partida ausente')
  const emitted = []
  const game = new Game({ database: emptyDatabase(), host: {
    captureWorld: () => structuredClone(world),
    async restoreWorld(incoming) {
      Object.assign(world, incoming)
      if (incoming.scene === 'broken') throw loadError
    },
  } })
  game.on('load', data => emitted.push(data))
  const state = game.state
  state.count = 9
  const storage = new MemoryStorage()
  game.saves.useStorage(storage)
  storage.set(2, { game: { ...game.saves.snapshot(), state: { count: 4 } }, world: { scene: 'broken', position: [4, 5, 6] } })
  await assert.rejects(game.api.save.load(2), error => error === loadError)
  assert.equal(game.state, state)
  assert.equal(game.state.count, 9)
  assert.deepEqual(world, { scene: 'current', position: [1, 2, 3] })
  assert.deepEqual(emitted, [])
  assert.equal(game.api.save.lastSlot, 0)
  assert.equal(game.api.save.busy, false)
})
