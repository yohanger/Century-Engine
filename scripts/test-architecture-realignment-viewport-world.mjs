// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Comprueba aislamiento de autoría, contexto temporal y políticas de visualización independientes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { PlayWorld, activePlayWorld, assertAuthoringWritable, copyWorldData } from '../apps/authoring/editor/play-world.js'
import { resolveRenderBase, applyShowFlags, effectiveView, DEFAULT_SHOW_FLAGS } from '../engine/runtime/viewport/view-settings.js'
import { normalizeRender } from '../engine/runtime/render/config.js'
import { SceneResources } from '../engine/runtime/scene/resources.js'
import { normalizeWorkspace } from '../apps/authoring/state/editor-workspace.js'
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8')
const fixture = () => ({id:'p',activeSceneId:'a',objects:[{id:'n',position:[1,2,3],light:{energy:2}}],materials:[{id:'m',color:'#ffffff'}],gameManagers:[{id:'g',rules:{canRun:true}}],render:{bloom:.9,ao:.5},settings:{}})
const terrain = {size:10,heights:'AAAA',splat:'AAAA'}
test('Copia mutable y referencias originales separadas',()=>{
 const p=fixture(), before=JSON.stringify(p), w=new PlayWorld(p,terrain)
 try {w.project.objects[0].position[0]=50;w.project.objects[0].light.energy=9;w.project.materials[0].color='#000000';w.project.gameManagers[0].rules.canRun=false;w.project.render.bloom=0;w.project.activeSceneId='b';assert.equal(JSON.stringify(p),before);assert.equal(w.editorProject,p);assert.notEqual(w.editorTerrain,terrain)}finally{w.close()}
 assert.equal(activePlayWorld(),null)
})
test('Las escenas temporales preservan datos sin modificar el origen de lectura',async()=>{
 const w=new PlayWorld(fixture(),terrain), original={objects:[{id:'b',position:[0,0,0]}]}
 try {const b=await w.readScene('b',async()=>original);b.objects[0].position[0]=6;assert.equal(original.objects[0].position[0],0);w.remember('b',b);b.objects[0].position[0]=7;const reread=await w.readScene('b',()=>{throw Error('no leer disco')});assert.equal(reread.objects[0].position[0],6);reread.objects[0].position[0]=8;assert.equal((await w.readScene('b',()=>null)).objects[0].position[0],6)}finally{w.close()}
})
test('Una lectura pendiente no puede publicar después de cerrar',async()=>{
 const w=new PlayWorld(fixture(),terrain);let resolve;const task=w.readScene('b',()=>new Promise(r=>resolve=r));w.close();const newer=new PlayWorld(fixture(),terrain)
 try{resolve({objects:[]});await assert.rejects(task,/finalizado/);assert.equal(w.close(),false);assert.equal(activePlayWorld(),newer)}finally{newer.close()}
})
test('Escrituras y apertura de otro contexto rechazadas mientras se ejecuta',()=>{
 const w=new PlayWorld(fixture(),terrain);try{assert.throws(assertAuthoringWritable,/persistencia editorial/);assert.throws(()=>new PlayWorld(fixture(),terrain),/activo/)}finally{w.close()};assert.doesNotThrow(assertAuthoringWritable)
})
test('Un proyecto con valores no finitos se rechaza antes de adquirir el contexto',()=>{assert.throws(()=>new PlayWorld({x:NaN},terrain),/no finito/);assert.equal(activePlayWorld(),null);assert.equal(copyWorldData(undefined),undefined)})
test('Show Flags desactivan contribuciones individuales sin mutar configuración del juego',()=>{
 const cfg=normalizeRender({bloom:.9,ao:.7,autoExposure:1,dofBlur:2,grain:.2,chromatic:.3,psx:true,psxAffine:true,vignette:.5,saturation:.4,tintStrength:.9}), before=JSON.stringify(cfg)
 const view=Object.fromEntries(Object.keys(DEFAULT_SHOW_FLAGS).map(k=>[k,false]));const edit=applyShowFlags(cfg,view,false)
 for(const k of ['bloom','ao','autoExposure','dofBlur','grain','chromatic','vignette','tintStrength'])assert.equal(edit[k],0,k)
 assert.equal(edit.saturation,1);assert.equal(edit.psx,false);assert.equal(edit.psxAffine,false);assert.equal(JSON.stringify(cfg),before);assert.deepEqual(applyShowFlags(cfg,view,true),cfg)
})
test('Play/Runtime consumen el mismo render sin preset editorial ni flags',()=>{
 const p={bloom:.8,ao:.6,resScale:.75},v={renderMethod:'compat',showBloom:false,fx:false,terrain:false,lights:false,wireframe:true,mode:'triangles'}
 assert.deepEqual(resolveRenderBase(p,v,true),normalizeRender(p));assert.notDeepEqual(resolveRenderBase(p,v,false),normalizeRender(p));assert.deepEqual(applyShowFlags(resolveRenderBase(p,v,true),v,true),normalizeRender(p));const g=effectiveView(v,true);assert.equal(g.terrain,true);assert.equal(g.lights,true);assert.equal(g.fx,true);assert.equal(g.wireframe,false);assert.equal(g.mode,'lit');assert.equal(v.showBloom,false)
})
test('Show Flags persisten en workspace y no se introducen en project.render',()=>{const w=normalizeWorkspace({view:{showBloom:false,showAO:false,showGrain:'false'}});assert.equal(w.view.showBloom,false);assert.equal(w.view.showAO,false);assert.equal(w.view.showGrain,true);assert.equal(Object.hasOwn(normalizeRender({showBloom:false}),'showBloom'),false)})
test('Renderer posee el contexto y compositor; Viewport solicita dibujo',()=>{const vp=read('engine/runtime/viewport/viewport.js'),r=read('engine/runtime/render/renderer.js');assert.match(vp,/new Renderer\(\)/);assert.match(vp,/this\.pipeline\.draw\(/);assert.doesNotMatch(vp,/new THREE\.WebGLRenderer|new LookPipeline/);assert.match(r,/new THREE\.WebGLRenderer/);assert.match(r,/new LookPipeline/);assert.match(r,/this\.renderer\.dispose\(\)/)})
test('El contrato de host distingue transición temporal y autoría',()=>{const host=read('apps/authoring/editor/editor-host.js'),project=read('apps/authoring/state/project.js'),db=read('apps/authoring/db.js'),hist=read('apps/authoring/state/history.js');assert.match(host,/activePlayWorld\(\) \? switchPlayScene\(id\) : switchScene\(id\)/);assert.match(project,/world\.remember\(previousId/);assert.match(project,/world\.readScene\(id/);assert.match(project,/export function saveNow[\s\S]{0,120}if \(activePlayWorld\(\)\)/);for(const fn of ['saveProject','saveScene','putAsset','deleteScene'])assert.match(db,new RegExp('function '+fn+'\\([^)]*\\) \\{\\s*assertAuthoringWritable\\(\\)'));for(const fn of ['commit','markDirty','resetHistory','undo','redo'])assert.match(hist,new RegExp('function '+fn+'\\([^)]*\\) \\{\\s*if \\(activePlayWorld\\(\\)\\)'))})
test('No hay ruta WebGPU activa en las entradas auditadas',()=>{for(const f of ['engine/runtime/render/gpu-cluster-draw.js','engine/runtime/render/gpu-cluster-data.js'])assert.equal(existsSync(new URL('../'+f,import.meta.url)),false);assert.doesNotMatch(read('vite.config.js'),/three\/webgpu|three\/tsl/);assert.doesNotMatch(read('scripts/electron-dev.mjs'),/enable-unsafe-webgpu|--webgpu/)})

test('Fallo al montar Play devuelve identidad y datos de autoría y libera la frontera',async()=>{
 const p=fixture(), before=JSON.stringify(p), st={project:p,view:{fx:false,showBloom:false},selectedIds:['n'],selectedId:'n',tool:'translate',canUndo:true,canRedo:true}
 let resumes=0,loads=0,selected=null
 const source=read('apps/authoring/editor/play-session.js').replace(/^import .+\n/gm,'').replace('export class EditorPlaySession','class EditorPlaySession')
 const Session=new Function('store','persistEditorWorkspace','preparePlayWorldPersistence','resumePlayWorldPersistence','PlayWorld','copyWorldData','prepareEditorSceneInstances',source+'\nreturn EditorPlaySession')(st,()=>{},async()=>{},()=>resumes++,PlayWorld,copyWorldData,async(_p,r)=>r)
 const ed={vp:{saveEditorView:()=>({camera:'original'}),restoreEditorView:s=>assert.equal(s.camera,'original'),overlay:{},controls:{}},setGameView(){},serializeTerrain:()=>terrain,async preparePlayResources(){return new SceneResources()},resources:new SceneResources(),enterPlayScene(scope,save){save({resources:this.resources});this.resources=scope},exitPlayScene(saved){this.resources.close();this.resources=saved.resources},async loadScene(rec,afterUnload,_projectId,transition){assert.equal(transition,loads===0?'enter-play':'exit-play');afterUnload?.();loads++;if(loads===1){st.project.objects[0].position[0]=999;rec.terrain.size=30;throw Error('montaje rechazado')}assert.equal(rec.terrain.size,10)},syncAll(){},syncEnvironment(){},async prepareSceneFrame(){assert.equal(st.project,p)},applyView(){},setSelection:id=>{selected=id}}
 const s=new Session(ed)
 try{await assert.rejects(s.begin(),/montaje rechazado/);assert.equal(st.project,p);assert.equal(JSON.stringify(p),before);assert.equal(st.canUndo,true);assert.equal(st.canRedo,true);assert.equal(st.view.showBloom,false);assert.equal(selected,'n');assert.equal(loads,2);assert.equal(resumes,1);assert.equal(activePlayWorld(),null);assert.equal(s.saved,null)}finally{s.world?.close()}
})
