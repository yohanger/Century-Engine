// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Construye una escena de modelos importados y mide el dibujo real de Century.
import { Editor } from '/apps/authoring/editor.js'
import { createProjectData } from '/apps/authoring/project.js'
import { store,setEditor,resetHistory,importModels,cancelPendingAutosave } from '/apps/authoring/store.js'
import { makeObject } from '/engine/runtime/nodes/index.js'
import { Terrain } from '/engine/runtime/geometry/terrain.js'
export function objGrid(n=32){
 const lines=['vn 0 1 0'];for(let z=0;z<=n;z++)for(let x=0;x<=n;x++)lines.push(`v ${x-n/2} 0 ${z-n/2}`,`vt ${x} ${z}`)
 const v=(x,z)=>{const i=z*(n+1)+x+1;return `${i}/${i}/1`}
 for(let side=0;side<2;side++){lines.push(`usemtl m${side}`);for(let z=0;z<n;z++)for(let x=side*n/2;x<(side+1)*n/2;x++)lines.push(`f ${v(x,z)} ${v(x,z+1)} ${v(x+1,z+1)}`,`f ${v(x,z)} ${v(x+1,z+1)} ${v(x+1,z)}`)}
 return lines.join('\n')
}
export const meshOf=(editor,id)=>{let result;editor.nodes.get(id)?.userData.visual.traverse(o=>{if(o.isMesh)result=o});return result}
export async function setup(){
 store.project=createProjectData('QA TriangHor','empty');store.project.objects=[];store.project.terrain.enabled=false;store.project.render.lod=false;store.project.render.staticOcclusion=false;store.locked=false;store.ui.mode='desktop'
 const editor=new Editor(document.querySelector('#viewport'));setEditor(editor)
 const t=new Terrain(32,8,store.project.terrain.layers);t.enabled=false;try{await editor.loadScene({terrain:t.serialize(),settings:store.project.settings})}finally{t.dispose()}
 editor.syncAll();editor.syncEnvironment();resetHistory()
 if(await importModels([new File([objGrid()],'trianghor-grid.obj')])!==1)throw Error('Importación OBJ no completada')
 const modelId=store.project.models[0].id
 for(const [id,mobility,x] of [['th-static','Static',-20],['th-movable','Movable',20],['th-stationary','Stationary',0]])store.project.objects.push(makeObject('model','model',{id,name:id,modelId,mobility,position:[x,0,id==='th-stationary'?35:0]}))
 editor.syncAll();editor.syncEnvironment();resetHistory();cancelPendingAutosave()
 editor.vp.grid.visible=false;editor.vp.overlay.visible=false;editor.vp.camera.position.set(0,105,45);editor.vp.camera.lookAt(0,0,12);editor.vp.controls.target.set(0,0,12);editor.vp.camera.updateMatrixWorld(true)
 editor._releaseViewDiagnosticLod()
 return editor
}
export function measure(editor){
 const vp=editor.vp,renderer=vp.pipeline.renderer, samples=[];vp.grid.visible=false;vp.overlay.visible=false
 const autoReset=renderer.info.autoReset;renderer.info.autoReset=false;for(let i=0;i<8;i++){renderer.info.reset();const s=performance.now();vp.pipeline.drawScene(0);const dt=performance.now()-s;if(i>=3)samples.push(dt)}
 renderer.info.autoReset=autoReset;samples.sort((a,b)=>a-b)
 return {cpuDrawMedianMs:samples[2],samples,drawTriangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,geometryCount:renderer.info.memory.geometries,heapUsed:performance.memory?.usedJSHeapSize??null,sourceTriangles:['th-static','th-movable','th-stationary'].map(id=>meshOf(editor,id)?.geometry.index.count/3)}
}
export async function cleanup(editor){cancelPendingAutosave();if(editor){await editor.player.stop();editor.dispose();setEditor(null)}}
