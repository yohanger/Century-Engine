// LF-GAME-MANAGER-G001: contratos del recurso y cableado de Editor/Player.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { strictJson } from '../engine/runtime/numeric-integrity.js'
import { normalizeGameManager, sceneGameManager, sceneGameConfig, MANAGER_FOLDER, MANAGER_EXT } from '../engine/runtime/game-manager.js'

const source = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')
const data = () => ({
  game: { player: 'fps', fov: 75, walk: 3 }, activeSceneId: 'sceneA',
  scenes: [{ id: 'sceneA', worldSettings: { gameManagerId: 'gm_a' } }, { id: 'sceneB' }, { id: 'sceneC', worldSettings: { gameManagerId: 'gone' } }],
  gameManagers: [{ id: 'gm_a', name: 'Cámara fija.gamemanager', player: 'none', camera: 'cam_a', profile: 'pr_a' }],
  profiles: [{ id: 'pr_a', name: 'Noche.profile' }],
})
test('GM-01: carpeta y extensión oficiales', () => { assert.equal(MANAGER_FOLDER, 'Assets/GameManagers'); assert.equal(MANAGER_EXT, '.gamemanager') })
test('GM-02: defaults sin jugador obligado', () => { const a = normalizeGameManager(); assert.equal(a.player, 'none'); assert.equal(a.camera, ''); assert.equal(a.profile, '') })
test('GM-03: acepta los campos persistidos de un recurso', () => { const a = normalizeGameManager(data().gameManagers[0]); assert.equal(a.player, 'none'); assert.equal(a.camera, 'cam_a'); assert.equal(a.profile, 'pr_a') })
test('GM-04: normaliza valores no válidos sin crear objetos', () => { const a = normalizeGameManager({ player: [], camera: {}, profile: 10 }); assert.equal(a.player, 'none'); assert.equal(a.camera, ''); assert.equal(a.profile, '') })
test('GM-05: admite identificador extensible de Player', () => { assert.equal(normalizeGameManager({ player: 'third_person' }).player, 'third_person') })
test('GM-06: evita identificadores inseguros de Player', () => { assert.equal(normalizeGameManager({ player: '<script>' }).player, 'none') })
test('GM-07: resolución por escena, no por primer elemento de la lista', () => { assert.equal(sceneGameManager(data(), 'sceneA').id, 'gm_a') })
test('GM-08: escena sin GameManager no lo crea', () => { assert.equal(sceneGameManager(data(), 'sceneB'), null) })
test('GM-09: referencia rota no genera un recurso fantasma', () => { assert.equal(sceneGameManager(data(), 'sceneC'), null) })
test('GM-10: escenario sin escenas no produce excepción', () => { assert.equal(sceneGameManager({}), null) })
test('GM-11: Player none prevalece solamente en escena asignada', () => { const p = data(); assert.equal(sceneGameConfig(p, 'sceneA').config.player, 'none'); assert.equal(sceneGameConfig(p, 'sceneB').config.player, 'none') })
test('GM-12: reglas del proyecto no se pierden al aplicar Player', () => { const r = sceneGameConfig(data()); assert.equal(r.config.walk, 3); assert.equal(r.config.fov, 75) })
test('GM-13: GameManager no hereda Player del proyecto', () => { const p = data(); p.gameManagers[0].player = 'inherit'; assert.equal(sceneGameConfig(p).config.player, 'none') })
test('GM-14: un perfil borrado no bloquea el juego', () => { const p = data(); p.profiles = []; assert.equal(sceneGameManager(p).profile, '') })
test('GM-15: la resolución no modifica el recurso guardado', () => { const p = data(); p.profiles = []; sceneGameManager(p); assert.equal(p.gameManagers[0].profile, 'pr_a') })
test('GM-16: los dos proyectos pueden compartir el mismo recurso sin sobrescribirse', () => { const p = data(); p.scenes[1].worldSettings = { gameManagerId: 'gm_a' }; assert.equal(sceneGameManager(p, 'sceneB').id, 'gm_a') })
test('GM-17: JSON conserva identidad, perfil y Player', () => { const p = structuredClone(data()); assert.deepEqual(sceneGameConfig(JSON.parse(JSON.stringify(p))).manager, sceneGameConfig(p).manager) })
test('GM-18: el registro de recursos se integra con allEntries y ensureFs', () => { const s = source('apps/authoring/project.js'); assert.match(s,/for \(const c of project\.gameManagers/); assert.match(s,/normalizeGameManagerResources\(meta\)/); assert.match(s,/gameManagers: \[\]/) })
test('GM-19: las escenas conservan la referencia al recurso fuera de objects', () => { const s = source('apps/authoring/project.js'); assert.match(s,/normalizeSceneWorldSettings\(s\)/); assert.match(s,/SCENE_KEYS = \['objects', 'environment', 'terrain', 'signalConnections'\]/) })
test('GM-20: el proyecto exportado incluye los recursos estructurados', () => { const s = source('engine/runtime/package/format.js'); assert.ok(!/gameManagers/.test(s.match(/const EDITOR_ONLY =[^\n]+/)?.[0] || '')); assert.match(source('engine/runtime/package/host.js'),/\.\.\.pkg\.game/) })
test('GM-21: Player usa la misma autoridad de GameManager al empezar y cambiar escenas', () => { const s = source('engine/runtime/events/play.js'); assert.match(s, /this\._managerScene\(\)/); assert.match(s,/new PlayerController\(this\)/);assert.match(s,/new GameMode\(this\.project\)/); assert.match(s,/this\.player\.applyConfig\(this\.game\?\.db\?\.player\)/) })
test('GM-22: la cámara existente tiene prioridad explícita del recurso y fallback main', () => { const s = source('engine/runtime/events/play-camera.js'); assert.match(s,/this\.gameMode\?\.resource\?\.camera/); const start=s.indexOf('export function resolveMainCamera('),end=s.indexOf('\nexport function placeCameraNode',start);const resolve=new Function(s.slice(start,end).replace('export function','function')+'\nreturn resolveMainCamera')();const cameras=[{id:'a',type:'camera',props:{main:true}},{id:'b',type:'camera',props:{main:false}}],nodes=new Map(cameras.map(c=>[c.id,{userData:{}}]));assert.equal(resolve(cameras,nodes,()=>true,'b').obj.id,'b');assert.equal(resolve(cameras,nodes,()=>true,'absent').obj.id,'a');assert.equal(resolve(cameras,nodes,c=>c.id!=='b','b').obj.id,'a') })
test('GM-23: perfil usa la ruta oficial y conserva Spawn como override', () => { const s = source('engine/runtime/events/play-profile.js'); assert.match(s, /this\.gameMode\?\.resource\?\.profile/); assert.match(s, /spawnObj\?\.props\?\.profile \|\| this\.gameMode\?\.resource\?\.profile/) })
test('GM-24: escenas del paquete exportan la dependencia GameManager', () => { const s = source('apps/authoring/levelpackage.js'); assert.match(s,/gameManagerId/); assert.match(s,/scan\(entry\.ref, id\)/) })
test('GM-25: importación .levelpackage acepta el recurso y remapea IDs', () => { const s = source('apps/authoring/levelpackage-import.js'); assert.match(s,/gamemanager: 'gameManagers'/); assert.match(s,/e\.kind === 'gamemanager'/); assert.match(s,/const ref = \{ \.\.\.meta, id: action\.id/) })
test('GM-26: la interfaz ofrece creación, edición y asignación', () => { assert.match(source('apps/editor/ui/components/ProjectPanel.vue'), /newGameManager/); assert.match(source('apps/editor/ui/components/WorldSettingsPanel.vue'), /assignSceneGameManager/); assert.match(source('apps/editor/ui/components/InspectorDock.vue'),/GameManagerEditor/) })
test('GM-27: borrado limpia referencias en todas las escenas', () => { const s = source('apps/authoring/state/game-managers.js'); assert.match(s,/for \(const scene of p\.scenes\)/) })
test('GM-29: .lfproj exporta GameManager como recurso JSON y no exige binario', () => { const s = source('apps/authoring/lfproj.js'); assert.match(s,/e\.kind === 'profile' \|\| e\.kind === 'gamemanager'/); assert.match(s,/zip\.file\(entryPath\(e\), strictJson\(e\.ref, e\.file\)\)/);const resource=data().gameManagers[0];assert.deepEqual(JSON.parse(strictJson(resource,resource.name)),resource);assert.throws(()=>strictJson({...resource,invalid:NaN},resource.name),/no finito/) })
test('GM-30: .lfproj recupera GameManager como recurso estructurado', () => { const s = source('apps/authoring/lfproj.js'); assert.match(s,/Object\.assign\(e\.ref, normalizeGameManager\(/) })
test('GM-28: ningún controlador nuevo ni compositor duplicado', () => { const s = source('engine/runtime/game-manager.js'); assert.equal((s.match(/export class GameMode/g)||[]).length,1);assert.doesNotMatch(s,/new PlayerController|new JoltWorld/); assert.ok(!s.includes('new WebGLRenderer')) })
