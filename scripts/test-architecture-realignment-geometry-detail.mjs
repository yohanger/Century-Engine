// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Verifica la asignación de autoridades geométricas y la liberación de recursos en las fronteras de escena.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SceneResources } from '../engine/runtime/scene/resources.js'
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8')
const load = (p,name,bindings) => new Function(...Object.keys(bindings),read(p).replace(/^import .+\n/gm,'').replace(/^export /gm,'')+'\nreturn '+name)(...Object.values(bindings))
const resource = () => ({count:0,dispose(){this.count++}})
class MathStub { set(){return this} copy(){return this} applyMatrix4(){return this} }
const clusterPath='engine/runtime/clusters/cluster-mesh.js'
const lodPath='engine/runtime/lod/lodmgr.js'
const bindings={Box3:MathStub,Frustum:MathStub,Matrix4:MathStub,Sphere:MathStub,Vector3:MathStub,trianglesOf:g=>g.attributes.position.count/3}
const Clusters=load(clusterPath,'ClusterMeshes',bindings)
const geo=()=>({uuid:'g',index:{count:6},attributes:{position:{count:6}},drawRange:{start:0,count:6},computeBoundingSphere(){},setIndex(i){this.index=i}})
const mesh=(g)=>({isMesh:true,geometry:g,visible:true,userData:{},children:[],parent:{},matrixWorld:{determinant:()=>1},updateWorldMatrix(){}})
test('Clústeres conservan el contrato de servicios y restauran índices compartidos incluso con instancias invisibles',()=>{
 const g=geo(),a=mesh(g),b=mesh(g),original=g.index,active={count:3};b.visible=false
 const nodes=[a],view={supportsMultiDraw:false,scene:{traverse:fn=>nodes.forEach(fn)},metrics:{},releaseGeometry(){}}
 const c=new Clusters(view,1);assert.equal(c.view,view);assert.notEqual(c.viewProjection,view);c.refreshGeometryUsers();assert.equal(c.add(a),true)
 const e=c.byMesh.get(a);e.sourceIndex=original;e.activeIndex=active;g.setIndex(active);nodes.push(b);c.refreshGeometryUsers()
 assert.equal(g.index,original);assert.equal(e.activeIndex,null);assert.equal(c.geometryUsers.get(g),2)
 assert.equal(c.sync(a,null,true),true);assert.equal(c.byMesh.get(a).legacyManaged,true);c.dispose();assert.equal(g.index,original)
})
test('El coordinador concede una sola autoridad de modificación y conserva el orden de actualización',()=>{
 const calls=[],tracked=new Set(),view={};const scope=new SceneResources()
 class Lod {constructor(v){this.view=v;this.enableLod=true;this.quality=1;this.meshes=[];this.terrains=[];this.foliages=[]} attach(){} hasMesh(m){return tracked.has(m)} hasTerrain(){return false} addMesh(m){tracked.add(m);calls.push(['lod',m]);return true} addTerrain(t){calls.push(['terrain',t])} addFoliage(){} prune(){} update(_cam,change){calls.push('update-lod');change(direct)} setBudgetQuality(q){this.quality=q} detach(){calls.push('detach-lod')}}
 class Cluster {constructor(v){this.view=v;this.entries=[]} refreshGeometryUsers(){} sync(m,_o,managed=false){calls.push(['cluster',m,managed]);return true} isDirect(m){return m===direct} prepareLod(m){calls.push(['restore',m])} update(){calls.push('update-cluster')} dispose(){calls.push('detach-cluster')}}
 const Detail=load('engine/runtime/scene/geometry-detail.js','GeometryDetail',{LodManager:Lod,ClusterMeshes:Cluster,StaticBatcher:class{}})
 const direct=mesh(geo()),batch=mesh(geo()),t={mesh:mesh(geo())};const vp={pipeline:{perf:{stats:{extra:{}}}},scene:{},requestRender(){},invalidateShadows(){}}
 const ed={vp,resources:scope,terrains:[t],host:{getObject:id=>({id,type:'mesh'}),project:{objects:[{id:'a',type:'mesh'},{id:'b',type:'mesh'}]}},nodes:new Map([['a',direct],['b',batch]])}
 const d=new Detail(ed,{editorDiagnostics:true});d.attach();assert.equal(vp.geometryDetail,d);assert.equal(tracked.has(direct),true);assert.equal(tracked.has(batch),false);assert.ok(calls.some(x=>Array.isArray(x)&&x[0]==='cluster'&&x[1]===direct&&x[2]===true));assert.equal(calls.some(x=>Array.isArray(x)&&x[0]==='terrain'),false)
 d.update({});assert.ok(calls.indexOf('update-lod')<calls.indexOf('update-cluster'));d.setBudgetQuality(.5);assert.equal(d.clusters.quality,.5);d.detach();assert.equal(vp.geometryDetail,null);assert.ok(calls.includes('detach-lod'));scope.close()
})
test('LOD libera niveles derivados al podar instancias y restaura la geometría original',()=>{
 const scope=new SceneResources(),base=resource(),derived=resource(),m=mesh(derived);m.parent=null;scope.retainCached(derived)
 const Lod=load(lodPath,'LodManager',{THREE:{Vector3:MathStub,Sphere:MathStub,Frustum:MathStub,Matrix4:MathStub}})
 const l=new Lod({releaseGeometry:g=>scope.forgetCached(g)}),set={levels:[{geo:base},{geo:derived}]},e={mesh:m,base,set,cur:1};l.meshes.push(e);l.byMesh.set(m,e);l.indexedLevels.set(base,set)
 l.prune();assert.equal(m.geometry,base);assert.equal(l.meshes.length,0);assert.equal(l.indexedLevels.size,0);assert.equal(derived.count,1);scope.close();assert.equal(derived.count,1);assert.equal(base.count,0)
})
test('La propiedad explícita de scripting sobre un recurso de nodo sobrevive al desmontaje',()=>{
 const s=new SceneResources(),g=resource(),n={geometry:g,children:[]};s.captureNode(n);s.ownScriptResource(g);s.releaseNode(n);assert.equal(g.count,0);s.releaseScriptResource(g);s.close();assert.equal(g.count,1)
})
test('La liberación fallida de un proveedor no impide desmontar el otro',()=>{
 const s=new SceneResources(),called=[];class Lod{constructor(){this.quality=1}detach(){called.push('lod')}}class Cluster{dispose(){throw Error('cluster')}}
 const Detail=load('engine/runtime/scene/geometry-detail.js','GeometryDetail',{LodManager:Lod,ClusterMeshes:Cluster,StaticBatcher:class{}}),vp={pipeline:{}};const d=new Detail({vp,resources:s});vp.geometryDetail=d;assert.throws(()=>d.detach(),AggregateError);assert.equal(vp.geometryDetail,null);assert.deepEqual(called,['lod']);s.close()
})
test('Los módulos especializados no instancian el otro ni se instancian desde Renderer',()=>{
 assert.doesNotMatch(read(lodPath),/new ClusterMeshes|from ['"].*cluster-mesh/);assert.doesNotMatch(read(clusterPath),/new LodManager|from ['"].*lodmgr/);assert.doesNotMatch(read('engine/runtime/render/renderer.js'),/new (LodManager|ClusterMeshes)/);assert.match(read('engine/runtime/render/look-passes.js'),/look\.pipeline\.renderer\.extensions/);assert.doesNotMatch(read('engine/runtime/render/look-passes.js'),/look\.vp/)
})

test('Un error de liberación no cancela el montaje de la escena restaurada',async()=>{
 const src=read('engine/runtime/scene-graph.js'),start=src.indexOf('  async loadScene('),end=src.indexOf('\n  }',start)+4
 const Graph=new Function('deserializeAll','return class {'+src.slice(start,end)+'}')( () => [{id:'restaurada'}] )
 const g=new Graph(),calls=[],first={id:1},second={id:2};const fail=Error('dispose falló')
 Object.assign(g,{radiance:{clearLights(){},reset(){}},nodeLifecycle:{active:true,stop(){},start(){calls.push('start')}},_releaseViewDiagnosticLod(){},_sceneLoading(){},hidePhysicalWater(){},nodes:new Map([[1,first],[2,second]]),objectsGroup:{children:[first,second],remove(){}},terrains:[{id:'vieja'}],_disposeNode(n){calls.push(n.id);if(n===first)throw fail},_unmountPiece(){calls.push('terrain')},terrainContext(){return {}},_mountPiece(t){calls.push(t.id)},_foliageCounts(){},applyView(){},syncSettings(){},applyRender(){},vp:{setGrid(){},requestRender(){calls.push('draw')}}})
 await assert.rejects(g.loadScene({terrain:{size:32},settings:{gridSize:1}},()=>calls.push('restore')),error=>error instanceof AggregateError&&error.errors.includes(fail))
 assert.deepEqual(calls,[1,2,'terrain','restore','restaurada','start','draw']);assert.equal(g._activeId,'restaurada')
})
