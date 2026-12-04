// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Comprueba propiedad de recursos, cargas asíncronas y restauración de contextos de ejecución.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RadianceSceneSession } from '../engine/integrations/radiance/session.js'
import { applyTextureSampling } from '../engine/runtime/render/texture-import.js'
import { SceneResources, modelResources } from '../engine/runtime/scene/resources.js'
import { PlayWorld, activePlayWorld, beginAuthoringWrite, drainAuthoringWrites, copyWorldData } from '../apps/authoring/editor/play-world.js'
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8')
const resource = () => ({ releases:0, dispose(){this.releases++} })
const deferred = () => { let resolve; const promise = new Promise(r=>resolve=r); return {promise,resolve} }
const turn = () => new Promise(resolve=>setImmediate(resolve))

test('Los recursos de modelos y cachés se liberan una vez por identidad',()=>{
 const a=new SceneResources(),b=new SceneResources(),g=resource(),m=resource(),t=Object.assign(resource(),{isTexture:true}),other=resource()
 m.map=t; a.trackGeometry(g);a.maps.set('t',t);a.models.set('a',{traverse:f=>{f({geometry:g,material:m});f({geometry:g,material:[m,m]})}});b.trackGeometry(other)
 assert.equal(modelResources(a.models.get('a')).size,3);assert.equal(a.close(),true);assert.equal(a.close(),false)
 assert.deepEqual([g.releases,m.releases,t.releases,other.releases],[1,1,1,0]);assert.equal(a.models.size,0);assert.equal(b.closed,false);b.close();assert.equal(other.releases,1)
})
test('Texturas auxiliares independientes y perezosas por contexto',()=>{
 const a=new SceneResources(),b=new SceneResources(); const x=a.texture('white',resource),y=b.texture('white',resource)
 assert.notEqual(x,y);assert.equal(a.texture('white',()=>{throw Error('duplicación')}),x);b.close();assert.equal(x.releases,0);assert.equal(y.releases,1);assert.throws(()=>b.texture('white',resource),/cerrado/);a.close()
})
test('Un error de dispose no impide liberar los demás recursos',()=>{
 const a=new SceneResources(),g=resource();a.trackGeometry({dispose(){throw Error('driver')}});a.trackGeometry(g)
 assert.throws(()=>a.close(),AggregateError);assert.equal(g.releases,1);assert.equal(a.closed,true);assert.equal(a.close(),false)
})
test('Play no adquiere autoridad mientras existen operaciones editoriales iniciadas',async()=>{
 const finish=beginAuthoringWrite();let drained=false;const waiting=drainAuthoringWrites().then(()=>drained=true)
 try{assert.throws(()=>new PlayWorld({id:'p'},{}),/escrituras editoriales/);await turn();assert.equal(drained,false)}finally{finish()}
 await waiting;const w=new PlayWorld({id:'p'},{});try{assert.throws(beginAuthoringWrite,/persistencia editorial/)}finally{w.close()}
 assert.equal(activePlayWorld(),null)
})
function textureFixture() {
 class Texture {constructor(image){this.image=image;this.isTexture=true;this.releases=0}dispose(){this.releases++}}
 const THREE={Texture,NoColorSpace:'linear',SRGBColorSpace:'srgb',RepeatWrapping:1}
 const text=read('engine/runtime/scene/textures.js').replace(/^import .+\n/gm,'').replace('export const texturesMethods','const texturesMethods')
 const methods=new Function('THREE','applyTextureSampling',text+'\nreturn texturesMethods')(THREE,applyTextureSampling)
 const pending=[],updates=[],host={project:{id:'p'},assetImage(){const d=deferred();pending.push(d);return d.promise}}
 return {graph:{...methods,host,resources:new SceneResources(),_resyncRoadTexture:id=>updates.push(id),_resyncSprites:id=>updates.push(id)},pending,updates}
}
test('Road y Sprite no publican una carga después de cerrar su contexto',async()=>{
 const {graph,pending,updates}=textureFixture(),old=graph.resources;graph._roadTexture('road');graph.spriteTexture('sprite');await turn();assert.equal(pending.length,2)
 old.close();graph.resources=new SceneResources();pending.forEach(d=>d.resolve({}));await turn();assert.equal(graph.resources.roadTextures.size,0);assert.equal(graph.resources.sprites.size,0);assert.equal(old.roadTextures.size,0);assert.equal(old.sprites.size,0);assert.deepEqual(updates,[]);graph.resources.close()
})
test('Una carga del editor suspendido queda en su propia caché sin actualizar Play',async()=>{
 const {graph,pending,updates}=textureFixture(),editor=graph.resources;graph._roadTexture('road');await turn();graph.resources=new SceneResources();pending[0].resolve({pixel:1});await turn()
 assert.equal(editor.roadTextures.size,1);assert.equal(graph.resources.roadTextures.size,0);assert.deepEqual(updates,[]);const texture=editor.roadTextures.get('road|color');graph.resources.close();assert.equal(texture.releases,0);editor.close();assert.equal(texture.releases,1)
})
test('Fallo de preparación no expone autoría ni desmonta el mundo editorial',async()=>{
 const p={id:'p',activeSceneId:'a',objects:[{id:'n',position:[1,2,3]}],settings:{}},before=JSON.stringify(p),st={project:p,view:{fx:false},selectedIds:['n'],selectedId:'n',canUndo:true,canRedo:true};let resumed=0,loads=0
 const source=read('apps/authoring/editor/play-session.js').replace(/^import .+\n/gm,'').replace('export class EditorPlaySession','class EditorPlaySession')
 const Session=new Function('store','persistEditorWorkspace','preparePlayWorldPersistence','resumePlayWorldPersistence','PlayWorld','copyWorldData','prepareEditorSceneInstances',source+'\nreturn EditorPlaySession')(st,()=>{},async()=>{},()=>resumed++,PlayWorld,copyWorldData,async(_p,r)=>r)
 const ed={vp:{saveEditorView:()=>({}),restoreEditorView(){},overlay:{},controls:{}},setGameView(){},serializeTerrain:()=>({size:1}),async preparePlayResources(project){assert.equal(st.project,p);assert.notEqual(project,p);project.objects[0].position[0]=99;throw Error('decodificación rechazada')},async loadScene(){loads++},syncAll(){},applyView(){},setSelection(){}}
 const session=new Session(ed);await assert.rejects(session.begin(),/decodificación rechazada/);assert.equal(st.project,p);assert.equal(JSON.stringify(p),before);assert.equal(st.view.fx,false);assert.equal(st.canUndo,true);assert.equal(loads,0);assert.equal(resumed,1);assert.equal(activePlayWorld(),null)
})
test('Los contextos gráficos restauran identidad y comparten únicamente el pipeline',()=>{
 class Group{constructor(){this.children=[]}add(n){this.children.push(n)}}
 const THREE={Scene:Group,Group,Vector2:class{constructor(x,y){this.x=x;this.y=y}}}
 const src=read('engine/runtime/scene-graph.js');const methods=src.slice(src.indexOf('  enterPlayScene('),src.indexOf('  /** Los recursos accesibles'))
 const Graph=new Function('THREE','makeWindUniforms','RadianceSceneSession','return class {'+methods+'}')(THREE,()=>({wind:{value:0}}),RadianceSceneSession),graph=new Graph(),editor=new SceneResources(),play=new SceneResources(),scene=new Group(),world=new Group(),objects=new Group(),critters=resource(),leaves=resource(),psx={step:{value:2}};let changes=0,saved
 graph.resources=editor;graph.objectsGroup=objects;graph.vp={scene,world,critters,leaves,psxUniforms:psx,pipeline:{sceneChanged(){changes++}}};graph._createSceneEffects=()=>{graph.vp.critters=resource();graph.vp.leaves=resource()}
 graph.radiance=graph.vp.radiance=new RadianceSceneSession(graph);const editorialRadiance=graph.radiance;
 graph.enterPlayScene(play,s=>saved=s);const playRadiance=graph.radiance;assert.notEqual(playRadiance,editorialRadiance);const playCritters=graph.vp.critters;assert.notEqual(graph.vp.scene,scene);assert.notEqual(graph.vp.world,world);assert.notEqual(graph.objectsGroup,objects);assert.notEqual(graph.vp.psxUniforms,psx);graph.vp.psxUniforms.step.value=9;assert.equal(psx.step.value,2)
 graph.exitPlayScene(saved);assert.equal(graph.radiance,editorialRadiance);assert.equal(playRadiance.diagnostics().state,'disposed');assert.equal(editorialRadiance.diagnostics().state,'idle');editorialRadiance.dispose();assert.equal(graph.vp.scene,scene);assert.equal(graph.vp.world,world);assert.equal(graph.objectsGroup,objects);assert.equal(graph.vp.psxUniforms,psx);assert.equal(graph.resources,editor);assert.equal(play.closed,true);assert.equal(playCritters.releases,1);assert.equal(critters.releases,0);assert.equal(leaves.releases,0);assert.equal(changes,2);editor.close()
})

test('Recursos compartidos entre nodos se liberan al retirar la última referencia',()=>{
 const scope=new SceneResources(),shared=resource(),cached=Object.assign(resource(),{isTexture:true}),privateA=resource(),privateB=resource()
 const a={children:[],geometry:shared,material:privateA},b={children:[],geometry:shared,material:privateB}
 scope.retainCached(cached);a.material.map=cached;scope.captureNode(a);scope.captureNode(b);scope.releaseNode(a)
 assert.deepEqual([shared.releases,privateA.releases,cached.releases],[0,1,0]);scope.releaseNode(b);assert.deepEqual([shared.releases,privateB.releases],[1,1]);scope.close();assert.equal(cached.releases,1);assert.equal(shared.releases,1)
})
test('La frontera lógica excluye hijos independientes, no gráficos de prefab',()=>{
 const a=resource(),b=resource(),c=resource(),scope=new SceneResources(),child={_lfNodeOwner:{id:'child'},geometry:b,children:[]}
 const root={geometry:a,children:[child,{userData:{kind:'object',prefabPart:true},geometry:c,children:[]}]}
 scope.captureNode(root);scope.captureNode(child);scope.releaseNode(root);assert.deepEqual([a.releases,b.releases,c.releases],[1,0,1]);scope.releaseNode(child);assert.equal(b.releases,1);scope.close()
})
test('Cambiar un material retira el anterior sin afectar el nuevo',()=>{
 const scope=new SceneResources(),previous=resource(),next=resource(),node={material:previous,children:[]}
 scope.captureNode(node);node.material=next;scope.captureNode(node);assert.equal(previous.releases,1);assert.equal(next.releases,0);scope.releaseNode(node);scope.close();assert.equal(next.releases,1)
})
test('Estados mutables y destructores pertenecen a cada contexto',()=>{
 const a=new SceneResources(),b=new SceneResources(),x=a.state('water',resource,v=>v.dispose()),y=b.state('water',resource,v=>v.dispose())
 assert.notEqual(x,y);assert.equal(a.state('water',resource),x);b.close();assert.equal(y.releases,1);assert.equal(x.releases,0);a.close();assert.equal(x.releases,1)
})
test('Viewport no vuelve a publicar alias de los servicios de Renderer',()=>{
 const vp=read('engine/runtime/viewport/viewport.js'),r=read('engine/runtime/render/renderer.js')
 assert.doesNotMatch(vp,/get (renderer|look|perf|occlusion|performanceController|renderCfg)\(/);assert.match(r,/configureLive\(cfg\)/);assert.match(r,/restoreContext\(\)/);assert.match(r,/setShaderGraphDocs\(shaders\)/)
})

function tree(parent = null) {
 const listeners = new Map()
 return {parent,children:[],addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn)},removeEventListener(type,fn){listeners.get(type)?.delete(fn)},emit(type,child){for(const fn of listeners.get(type)||[])fn({child})},traverse(fn){fn(this);for(const child of this.children)child.traverse(fn)},add(child){this.children.push(child);child.parent=this;this.emit('childadded',child)},remove(child){this.children=this.children.filter(n=>n!==child);child.parent=null;this.emit('childremoved',child)}}
}
test('Un recurso temporal separado en el mismo turno conserva propietario y se libera',()=>{
 const scope=new SceneResources(),scene=tree(),root=tree();scene.add(root);scope.exposeScriptTree(root)
 const child=tree();child.geometry=resource();child.material=resource();root.add(child);root.remove(child);scope.captureScriptResources()
 assert.equal(scope.scriptListeners.has(child),false);assert.equal(scope.scriptRoots.has(child),false);assert.equal(child.geometry.releases,0)
 scope.close();assert.equal(child.geometry.releases,1);assert.equal(child.material.releases,1)
})
test('Recursos externos al árbol requieren registro y no se pueden liberar mientras están montados',()=>{
 const scope=new SceneResources(),root=tree(),g=scope.ownScriptResource(resource()),detached=scope.ownScriptResource(resource());root.isScene=true;root.geometry=g;scope.exposeScriptTree(root)
 assert.throws(()=>scope.releaseScriptResource(g,[root]),/sigue en uso/);assert.equal(g.releases,0);assert.equal(scope.releaseScriptResource(detached),true);scope.close();assert.equal(detached.releases,1);assert.equal(g.releases,1)
})
test('Un recurso mutable de autoría no se adopta ni se libera desde Play',()=>{
 const editor=new SceneResources(),play=new SceneResources(),g=resource(),root=tree();editor.retainCached(g);root.geometry=g
 assert.throws(()=>play.exposeScriptTree(root),/otro contexto/);assert.throws(()=>play.ownScriptResource(g),/otro contexto/);play.close();assert.equal(g.releases,0);editor.close();assert.equal(g.releases,1)
})
test('Uniforms anidados de un shader quedan registrados',()=>{
 const scope=new SceneResources(),root=tree(),tex=Object.assign(resource(),{isTexture:true});root.material=Object.assign(resource(),{uniforms:{struct:{value:{layers:[{map:tex}]}}}});scope.exposeScriptTree(root);scope.close();assert.equal(tex.releases,1)
})
test('Renderer recibe datos de vista y servicios, no una instancia Viewport',()=>{
 const vp=read('engine/runtime/viewport/viewport.js'),r=read('engine/runtime/render/renderer.js');assert.match(vp,/this\.pipeline\.attach\(Object\.freeze\(/);assert.doesNotMatch(r,/this\.viewport|from ['"]\.\.\/viewport\//);assert.match(r,/new LookPipeline\(view, this\)/);assert.match(r,/this\.view\.resolveConfig\(cfg\)/)
})

function readinessFixture() {
 const source=read('engine/runtime/scene-graph.js'),start=source.indexOf('  async prepareSceneFrame('),end=source.indexOf('  /** Cambia solo la escena',start)
 const Graph=new Function('return class {'+source.slice(start,end)+'}')()
 const graph=new Graph(),scope=graph.resources=new SceneResources(),phases=[]
 const pending=deferred(),entered=deferred();let draws=0
 graph.host={project:{activeSceneId:'a'}};graph.terrains=[]
 graph.radiance={async prepareScene(){entered.resolve();await pending.promise}}
 graph.vp={scene:{},pipeline:{available:true,contextGeneration:1,renderer:{getContext:()=>({NO_ERROR:0,getError:()=>0})},drawScene(){draws++}}}
 return {graph,scope,phases,pending,entered,draws:()=>draws,run:signal=>graph.prepareSceneFrame(p=>phases.push(p),signal)}
}
test('Readiness awaits texture promises and optical preparation before submitting the first frame',async()=>{
 const f=readinessFixture(),texture=deferred();f.scope.mapLoading.set('map',texture.promise)
 let ready=false;const task=f.run().then(()=>{ready=true})
 await turn();assert.deepEqual(f.phases,['textures']);assert.equal(ready,false);assert.equal(f.draws(),0)
 f.scope.maps.set('map',{});f.scope.mapLoading.delete('map');texture.resolve()
 await f.entered.promise;assert.deepEqual(f.phases,['textures','radiance']);assert.equal(ready,false);assert.equal(f.draws(),0)
 f.pending.resolve();await task;assert.deepEqual(f.phases,['textures','radiance','frame']);assert.equal(f.draws(),1);assert.equal(ready,true)
})
test('Readiness rejects a retired scene or GPU generation and never publishes a first frame',async()=>{
 for(const invalidate of [f=>{f.graph.host.project={activeSceneId:'b'}},f=>{f.graph.vp.pipeline.contextGeneration++}]){
  const f=readinessFixture(),task=f.run();await f.entered.promise;invalidate(f);f.pending.resolve();await assert.rejects(task,/obsoleta|Generación WebGL2/);assert.equal(f.draws(),0)
 }
})
test('Readiness propagates material loading failure even when the request finished before the barrier',async()=>{
 const f=readinessFixture(),error=Error('missing texture');f.scope.mapFailed.set('map',error)
 await assert.rejects(f.run(),e=>e instanceof AggregateError&&e.errors.includes(error));assert.equal(f.draws(),0);assert.deepEqual(f.phases,['textures'])
})

test('El diagnóstico identifica propietario y recurso sin adoptar ni liberar recursos ajenos',()=>{
 const a=new SceneResources('EditorWorld'),b=new SceneResources('PlayWorld'),g=Object.assign(resource(),{type:'BufferGeometry',uuid:'editor-geo'}),m=resource()
 a.retainCached(g)
 const root={_lfNodeOwner:{id:'mesh-1',type:'primitive',name:'Malla'},geometry:g,material:m,children:[]}
 assert.throws(()=>b.captureNode(root),e=>e.resourceOwnership.resourceId==='editor-geo'&&e.resourceOwnership.nodeId==='mesh-1'&&e.resourceOwnership.owner.startsWith('EditorWorld:')&&e.resourceOwnership.requestedOwner.startsWith('PlayWorld:'))
 assert.equal(b.nodeResources.size,0);assert.equal(b.references.size,0)
 b.discardUnpublishedNode(root);assert.equal(m.releases,1);assert.equal(g.releases,0);b.close();assert.equal(g.releases,0);a.close();assert.equal(g.releases,1)
})

test('La carga transaccional no reinicia Radiance ni desmonta autoría al entrar; al salir solo descarga Play',async()=>{
 const text=read('engine/runtime/scene-graph.js'),start=text.indexOf('  async loadScene('),end=text.indexOf('  /** Devuelve al mundo',start)
 const playTerrain={id:'play'},editorTerrain={id:'editor'},authorNode={id:'author'},playNode={id:'play'},calls=[]
 const Graph=new Function('deserializeAll','return class {'+text.slice(start,end)+'}')(()=>[playTerrain]),g=new Graph()
 const author={async settleForWorldSwitch(){calls.push('settle')},clearLights(){calls.push('author-clear')},reset(){calls.push('author-reset')}},play={clearLights(){calls.push('play-clear')},reset(){calls.push('play-reset')}}
 const nodes=new Map([['author',authorNode]]),terrains=[editorTerrain],group={children:[authorNode],remove(n){this.children=this.children.filter(x=>x!==n)}}
 Object.assign(g,{radiance:author,nodes,terrains,objectsGroup:group,nodeLifecycle:{active:false,stop(){}},_releaseViewDiagnosticLod(){},_sceneLoading(){},hidePhysicalWater(){},_disposeNode(n){calls.push('dispose-'+n.id)},_unmountPiece(t){calls.push('unmount-'+t.id)},terrainContext(){},_mountPiece(t){calls.push('mount-'+t.id)},_foliageCounts(){},applyView(){},syncSettings(){},applyRender(){},vp:{setGrid(){},requestRender(){}}})
 const rec={terrain:{size:64},settings:{gridSize:1}}
 await g.loadScene(rec,()=>{g.radiance=play;g.nodes=new Map([['play',playNode]]);g.objectsGroup={children:[playNode],remove(n){this.children=this.children.filter(x=>x!==n)}}},'p','enter-play')
 assert.deepEqual(calls,['settle','mount-play']);assert.equal(nodes.get('author'),authorNode);assert.equal(group.children[0],authorNode)
 await g.loadScene(rec,()=>{g.radiance=author;g.nodes=nodes;g.terrains=terrains;g.objectsGroup=group},'p','exit-play')
 assert.deepEqual(calls,['settle','mount-play','play-clear','play-reset','dispose-play','unmount-play']);assert.equal(g.nodes,nodes);assert.equal(g.terrains,terrains)
 author.settleForWorldSwitch=async()=>{throw Error('preparación pendiente')};await assert.rejects(g.loadScene(rec,()=>assert.fail('publicación prematura'),'p','enter-play'),/preparación pendiente/);assert.equal(g.nodes,nodes);assert.equal(g.radiance,author)
})

test('La reconstrucción rechazada conserva el nodo anterior y no publica el candidato',()=>{
 const source=read('engine/runtime/scene/objects.js'),start=source.indexOf('  _rebuild(obj)'),end=source.indexOf('  /** Las calcomanías',start)
 const author=new SceneResources('EditorWorld'),play=new SceneResources('PlayWorld'),foreign=resource(),local=resource()
 author.retainCached(foreign)
 const old={children:[]},candidate={children:[],geometry:foreign,material:local},obj={id:'n',type:'primitive'}
 const Graph=new Function('requiredNodeDef','setPbrEnv','return ({'+source.slice(start,end)+'})')( ()=>({build:()=>candidate,update(){assert.fail('No debe actualizar el recurso ajeno')}}),()=>{})
 const graph={...Graph};Object.assign(graph,{resources:play,nodes:new Map([['n',old]]),_ctx(){return{}},_nodeReplacing(){assert.fail('No debe desmontar autoría')}})
 assert.throws(()=>graph._rebuild(obj),e=>e.resourceOwnership.nodeId==='n');assert.equal(graph.nodes.get('n'),old);assert.equal(foreign.releases,0);assert.equal(local.releases,1);assert.equal(play.nodeResources.size,0);play.close();author.close()
})

test('La actualización de materiales reactiva el entorno PBR del SceneGraph consumidor',()=>{
 const source=read('engine/runtime/scene/environment.js'),start=source.indexOf('  refreshMaterials()'),end=source.indexOf('  _mapTexture(',start),calls=[]
 const methods=new Function('setPbrEnv','getDef','return ({'+source.slice(start,end)+'})')(env=>calls.push(env),()=>({update:()=>calls.push('update')}))
 const env={},graph={...methods,pbrEnvironment:env,nodes:new Map([['n',{userData:{mat:{isMeshPhysicalMaterial:true}}}]]),host:{getObject:()=>({type:'primitive'})},vp:{requestRender:()=>calls.push('render')}}
 graph.refreshMaterials();assert.deepEqual(calls,[env,'update','render'])
})


test('Cerrar el contexto cancela la barrera sin esperar una textura que no responde',async()=>{
 const f=readinessFixture(),texture=deferred();f.scope.mapLoading.set('map',texture.promise)
 const task=f.run();await turn();f.scope.close()
 await assert.rejects(task,e=>e.name==='AbortError');assert.equal(f.draws(),0)
 texture.resolve();await turn();assert.equal(f.draws(),0)
})
test('Stop cancela la espera óptica sin publicar un fotograma tardío',async()=>{
 const f=readinessFixture(),controller=new AbortController(),reason=new DOMException('Stop','AbortError')
 const task=f.run(controller.signal);await f.entered.promise;controller.abort(reason)
 await assert.rejects(task,e=>e===reason);assert.equal(f.draws(),0)
 f.pending.resolve();await turn();assert.equal(f.draws(),0);f.scope.close()
})
test('Una preparación cancelada antes de comenzar no solicita dependencias',async()=>{
 const f=readinessFixture(),controller=new AbortController();controller.abort()
 await assert.rejects(f.run(controller.signal),e=>e.name==='AbortError');assert.deepEqual(f.phases,[]);assert.equal(f.draws(),0);f.scope.close()
})
