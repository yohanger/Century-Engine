// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Comprueba la validez, propiedad y liberación de los índices visuales con Three.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { computeTriangHor } from 'trianghor'
import { SceneResources } from '../engine/runtime/scene/resources.js'
import { meshInput,meshBakeRecord,meshBakeCandidates,meshCandidateCurrent,withTriangHorDraw,meshHasTriangHorPlan,sourceGeometryDuringTriangHorDraw,triangHorDrawStats } from '../engine/integrations/trianghor/mesh-consumer.js'
function fixture(){
 const g=new THREE.PlaneGeometry(4,4,8,8),m=new THREE.MeshStandardMaterial(),mesh=new THREE.Mesh(g,m),root=new THREE.Group(),visual=new THREE.Group(),world=new THREE.Group();root.userData.visual=visual;root.add(visual);visual.add(mesh);world.add(root);root._lfNodeOwner={id:'a',type:'mesh',mobility:'Movable'}
 const graph={nodes:new Map([['a',root]]),vp:{world,psxUniforms:{step:{value:0}}},resources:new SceneResources('malla')};const input=meshInput(mesh),record=meshBakeRecord([0],input,computeTriangHor(input.input));assert.ok(record);root._lfNodeOwner.triangHorBake=[record];return {g,m,mesh,root,world,graph,record,input,close(){graph.resources.close();g.dispose();m.dispose()}}
}
function run(name,fn){test(name,()=>{const f=fixture();try{fn(f)}finally{f.close()}})}
run('Malla rígida: elegibilidad independiente de movilidad',({graph,root,mesh})=>{for(const mobility of ['Static','Movable','Stationary']){root._lfNodeOwner.mobility=mobility;assert.equal(meshBakeCandidates(graph).length,1)}assert.ok(meshHasTriangHorPlan(mesh))})
run('Resultado de dibujo y fuente separados',({g,mesh,graph,record})=>{const source=Array.from(g.index.array);withTriangHorDraw(graph,()=>{assert.notEqual(mesh.geometry,g);assert.equal(mesh.geometry.index.count,record.triangles*3);assert.equal(sourceGeometryDuringTriangHorDraw(mesh),g)});assert.equal(mesh.geometry,g);assert.deepEqual(Array.from(g.index.array),source);assert.equal(triangHorDrawStats(graph).triangles,record.triangles)})
run('Caché se reutiliza para transformaciones externas',({graph,mesh})=>{let draw;withTriangHorDraw(graph,()=>draw=mesh.geometry);mesh.position.x=7;mesh.scale.set(2,2,2);withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,draw))})
run('Mutación de UV invalida plan',({graph,mesh,g})=>{g.attributes.uv.setX(1,.33);g.attributes.uv.needsUpdate=true;withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,g))})
run('Mutación de índice invalida plan',({graph,mesh,g})=>{g.index.setX(0,7);g.index.needsUpdate=true;withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,g))})
run('Registro dañado no se dibuja',({graph,record,mesh,g})=>{record.index[0]=99999;withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,g))})
run('Material dinámico y PSX usan fuente',({graph,mesh,g,m})=>{m.userData.rt={key:'custom'};assert.equal(meshInput(mesh),null);withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,g));delete m.userData.rt;graph.vp.psxUniforms.step.value=1;withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,g))})
run('Materiales de atlas conservan fuente',({graph,mesh,g,m})=>{m.lightMap=new THREE.Texture();withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,g));m.lightMap.dispose();m.lightMap=null})
run('Geometría con deformación no compatible',({mesh,g})=>{g.morphAttributes.position=[g.attributes.position.clone()];assert.equal(meshInput(mesh),null)})
run('Excepción restaura la geometría',({graph,mesh,g})=>{assert.throws(()=>withTriangHorDraw(graph,()=>{throw Error('dibujo')}),/dibujo/);assert.equal(mesh.geometry,g)})
run('El retiro de una malla libera sus índices derivados',({graph,root,mesh})=>{let disposed=0;withTriangHorDraw(graph,()=>mesh.geometry.addEventListener('dispose',()=>disposed++));root.removeFromParent();graph.nodes.delete('a');graph._clusterGraphRevision=1;withTriangHorDraw(graph,()=>{});assert.equal(disposed,1)})
run('Cambio de autoridad del objeto invalida candidato en curso',({graph,root,input})=>{const c=meshBakeCandidates(graph)[0];assert.ok(meshCandidateCurrent(graph,c,input.signature));root._lfNodeOwner={...root._lfNodeOwner};assert.equal(meshCandidateCurrent(graph,c,input.signature),false)})
run('Instancias con fuente compartida no duplican la copia de dibujo',({graph,root,world,mesh,record})=>{const r=new THREE.Group(),v=new THREE.Group(),second=new THREE.Mesh(mesh.geometry,mesh.material);r.userData.visual=v;r.add(v);v.add(second);world.add(r);r._lfNodeOwner={id:'b',type:'mesh',triangHorBake:[structuredClone(record)]};graph.nodes.set('b',r);withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,second.geometry));assert.equal(mesh.geometry,second.geometry)})
run('Registros duplicados para una malla se rechazan sin alterar autoría',({graph,root,record,mesh,g})=>{root._lfNodeOwner.triangHorBake.push(structuredClone(record));withTriangHorDraw(graph,()=>assert.equal(mesh.geometry,g));assert.equal(mesh.geometry,g)})
