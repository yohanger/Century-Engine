// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Verifica las rutas editoriales de creación y su independencia de la activación de herramientas.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const panel = read('apps/editor/ui/components/ProjectPanel.vue')
const state = read('apps/authoring/state/state.js')
const selection = state.slice(state.indexOf('export function selectProjectResource'), state.indexOf('export function setEditor'))
const selectionFn = store => runInNewContext(selection.replace('export function','function')+'\nselectProjectResource', {store})
const cases = [ ['newShader','createShader','shader'], ['newShaderGraph','createShaderGraph','shader'], ['newProfile','createProfile','profile'], ['newVfx','createVfx','vfx'], ['newLiquid','createLiquid','liquid'], ['newMaterial','createMaterial','material'], ['newGameManager','createGameManager','gamemanager'], ['newUi','createUi','ui'] ]
for (const [action, factory, kind] of cases) test(`Project: ${action} crea una vez y selecciona sin activar`, () => {
  const start = panel.indexOf(`function ${action}(`), end = panel.indexOf('\nfunction ', start+1)
  assert.ok(start>=0&&end>start)
  const resource={id:'resource',folder:'Assets/New'}, folder={value:'Assets'}, calls=[]
  const ctx={folder,filter:{value:'old filter'},ROOT_FOLDER:'Assets', [factory]:()=>{calls.push('create');return resource},goto:path=>{folder.value=path;calls.push('folder')},setSel:list=>{calls.push('select');assert.equal(list.length,1);assert.equal(list[0].id,resource.id);assert.equal(list[0].kind,kind)}}
  const create=runInNewContext(panel.slice(start,end)+`\n${action}`,ctx)
  create('Assets/New')
  assert.equal(calls.filter(v=>v==='create').length,1)
  assert.equal(calls.at(-1),'select')
  assert.equal(folder.value,resource.folder)
})
test('Selección compartida conserva escena, documento, modal y workspace',()=>{
  const store={project:{activeSceneId:'scene'},projFolder:'Assets',projSel:null,prefs:{bottomTab:'timeline',rightTab:'world',rightOpen:false,dockLayout:{marker:1}},ui:{mode:'desktop',viewTab:'code',shaderWorkspace:true},modal:'shader',shaderEditId:'old',scriptEditId:'old-script',timelineId:'old-timeline',temporalSelection:{kind:'key'}}
  const {project,ui,modal,shaderEditId,scriptEditId,timelineId}=store, layout=store.prefs.dockLayout
  const resource={id:'new',folder:'Assets/Shaders'};assert.equal(selectionFn(store)('shader',resource),resource)
  assert.equal(store.projFolder,resource.folder);assert.equal(store.projSel.id,resource.id);assert.equal(store.projSel.kind,'shader');assert.equal(store.temporalSelection,null)
  assert.equal(store.prefs.rightTab,'object');assert.equal(store.prefs.rightOpen,true);assert.equal(store.prefs.bottomTab,'timeline');assert.equal(store.prefs.dockLayout,layout)
  assert.equal(store.project,project);assert.equal(store.ui,ui);assert.equal(ui.viewTab,'code');assert.equal(store.modal,modal);assert.equal(store.shaderEditId,shaderEditId);assert.equal(store.scriptEditId,scriptEditId);assert.equal(store.timelineId,timelineId)
  selectionFn(store)('shader',null);assert.equal(store.projSel.id,resource.id)
})
test('Comandos de creación y aperturas explícitas son entradas separadas',()=>{
  const commands=read('apps/authoring/commands.js')
  for(const [id,kind,factory] of [['game.uidoc','ui','createUi'],['game.shader','shader','createShader'],['game.shaderGraph','shader','createShaderGraph']]) {
    const line=commands.split('\n').find(v=>v.includes(`add('${id}'`));assert.ok(line)
    let handler;const calls=[];const resource={id:'new'}
    runInNewContext(line,{add:(_id,_name,config)=>{handler=config.run},[factory]:()=>{calls.push('create');return resource},selectProjectResource:(k,r)=>{assert.equal(k,kind);assert.equal(r,resource);calls.push('select')}})
    handler();assert.deepEqual(calls,['create','select'])
  }
  const activate=panel.slice(panel.indexOf('function activate(it)'),panel.indexOf('// ---------- renombrar'))
  for(const method of ['openShaderEditor','openUiEditor','openScriptEditor','openTimelineEditor','openNativeCinematic','switchScene']) assert.match(activate,new RegExp(method+'\\(it.id\\)'))
})
test('Timeline y Cinematic conservan sus diálogos y no abren al aceptar',()=>{
  for(const [file,fn,next,kind] of [['timelines','createTimelineDialog','duplicateTimeline','timeline'],['film','createNativeCinematicDialog','duplicateNativeCinematic','cinematic']]) {
    const source=read(`apps/authoring/state/${file}.js`),body=source.slice(source.indexOf(`function ${fn}(`),source.indexOf(`function ${next}(`))
    assert.match(body,/await askText\(/);assert.match(body,new RegExp(`selectProjectResource\\('${kind}',`));assert.doesNotMatch(body,/await openNativeCinematic\(|openTimelineEditor\(/)
  }
})
test('Los inspectores conservan la asignación sin activar editores adicionales',()=>{
  for(const [file,assignment,kind] of [['GameManagerEditor','patch(\'profile\', pr.id)','profile'],['WorldSettingsPanel','assignSceneGameManager(g.id)','gamemanager'],['ProfileSlot','set(d.id)','profile'],['Inspector',"cvSet('ui', d.id)",'ui'],['UiSlotsModal','setUiSlot(r.key, d.id, true)','ui'],['MaterialSection','choose(m.id)','material'],['RoadPanel','selectMaterial(k, m.id)','material']]) {
    const source=read(`apps/editor/ui/components/${file}.vue`),start=source.indexOf(assignment);assert.ok(start>=0,file)
    assert.match(source.slice(start,start+130),new RegExp(`selectProjectResource\\('${kind}',`),file)
  }
})
test('Crear escena por defecto no cambia escena activa; activación explícita permanece',()=>{
  const source=read('apps/authoring/state/project.js'),body=source.slice(source.indexOf('export async function addScene('),source.indexOf('export async function duplicateScene('))
  assert.match(body,/select = false/);assert.match(body,/if \(select\) await switchScene\(scene.id\)/);assert.match(body,/else selectProjectResource\('scene', scene\)/)
})
test('Shader Graph incorpora el grafo antes del commit de creación',()=>{
  const source=read('apps/authoring/state/shaders.js'),start=source.indexOf('export function createShader('),end=source.indexOf('/** Guarda el grafo',start)
  const project={shaders:[]},snapshots=[],graph={nodes:[]},ctx={store:{project},normFolder:x=>x,uniqueFileName:(_p,_f,n)=>n,uid:()=> 'id',addFolderChain(){},commit(){snapshots.push(JSON.parse(JSON.stringify(project.shaders)))},newGraph:()=>graph,compileGraph:()=>({code:'GLSL'}),SHADER_TEMPLATE:'default'}
  const create=runInNewContext(source.slice(start,end).replaceAll('export function','function')+'\ncreateShaderGraph',ctx)
  const doc=create();assert.equal(doc.graph,graph);assert.equal(snapshots.length,1);assert.deepEqual(snapshots[0][0].graph,graph);assert.equal(snapshots[0][0].code,'GLSL')
})
