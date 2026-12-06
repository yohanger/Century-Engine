// LF-SCENE-CLIPBOARD-G001 — código real de la selección, duplicación y portapapeles bajo dependencias editoriales simuladas.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fixture as sceneFixture } from './fixtures/editor/scene-operation-harness.mjs'
import { isTriMeshSource, remapTriMeshSourceIds } from '../engine/runtime/physics/trimesh-source.js'
const read = (path) => readFileSync(new URL('../'+path, import.meta.url), 'utf8')
const stateSource=read('apps/authoring/state/objects.js')
const keysSource=read('apps/authoring/editor/keys.js')
const commandsSource=read('apps/authoring/commands.js')
const placementSource=read('apps/authoring/editor/placement.js')
const original=(id,name,position=[0,0,0],parentId=null,extra={})=>({id,name,type:'mesh',kind:'cube',position,rotation:[0,0,0],scale:[1,1,1],parentId,props:{mesh:{v:[[1,2,3]],f:[]}},...extra})
const norm=(a)=>JSON.parse(JSON.stringify(a))
const fixture=(objects=[original('a','Cubo')],selected=['a'])=>{const f=sceneFixture(objects,selected);return {...f,log:f.logs}}
test('SC-01 · Ctrl+C crea instantánea sin modificar escena ni Undo',()=>{
 const f=fixture();assert.equal(f.copySelected(),true);assert.equal(f.store.project.objects.length,1);assert.deepEqual(f.log,[])
})
test('SC-02 · Ctrl+V crea nuevos IDs, misma geometría pero objetos independientes',()=>{
 const f=fixture();f.copySelected();const made=f.pasteSelected();assert.equal(made.length,1)
 assert.notEqual(made[0].id,'a');assert.deepEqual(norm(made[0].props.mesh),norm(f.getObject('a').props.mesh));assert.notStrictEqual(made[0].props.mesh,f.getObject('a').props.mesh)
 made[0].props.mesh.v[0][0]=42;assert.equal(f.getObject('a').props.mesh.v[0][0],1)
 assert.deepEqual(norm(made[0].position),[0,0,-2]);assert.equal(f.log.filter(i=>Array.isArray(i)&&i[0]==='commit').length,1)
})
test('SC-03 · pegar varias raíces conserva offsets mundiales',()=>{
 const f=fixture([original('a','A',[2,0,0]),original('b','B',[5,2,0])],['a','b']);f.copySelected();f.select();const made=f.pasteSelected();assert.equal(made.length,2)
 assert.deepEqual(norm(made.map(m=>m.position)),[[2,0,-2],[5,2,-2]])
 assert.equal(f.log.filter(i=>Array.isArray(i)&&i[0]==='commit').length,1)
})
test('SC-04 · subárbol conserva jerarquía y transformaciones locales de hijos',()=>{
 const f=fixture([original('a','Grupo',[5,0,0],null,{type:'group'}),original('b','Cubo',[1,0,0],'a')],['a','b'])
 f.copySelected();f.select();const made=f.pasteSelected();assert.equal(made.length,2)
 const root=made.find(m=>m.type==='group'),child=made.find(m=>m.type==='mesh');assert.equal(child.parentId,root.id)
 assert.deepEqual(norm(child.position),[1,0,0]);assert.deepEqual(norm(root.position),[5,0,-2]);assert.equal(f.store.selectedIds.length,1)
})
test('SC-05 · el padre seleccionado al pegar sustituye al padre de origen',()=>{
 const f=fixture([original('parent','Padre',[10,0,0],null,{type:'group'}),original('a','Hijo',[2,0,0],'parent')],['a'])
 f.copySelected();f.select('parent');const made=f.pasteSelected();assert.equal(made[0].parentId,'parent');assert.deepEqual(norm(made[0].position),[0,0,-2]);
})
test('SC-06 · padres externos eliminados no dejan IDs huérfanos',()=>{
 const f=fixture([original('parent','Padre',[10,0,0],null,{type:'group'}),original('a','Hijo',[2,0,0],'parent')],['a']);f.copySelected()
 f.store.project.objects=[];f.select();const made=f.pasteSelected();assert.equal(made[0].parentId,null)
 assert.deepEqual(norm(made[0].position),[12,0,-2])
})
test('SC-07 · un padre dentro de prefab no absorbe la copia',()=>{
 const f=fixture([original('parent','Prefab',[10,0,0],null,{type:'group',prefabId:'pf1'}),original('a','Hijo',[2,0,0],'parent')],['a']);f.copySelected()
 f.select('parent');assert.equal(f.pasteSelected(),false);assert.equal(f.store.project.objects.length,2);assert.match(f.log.at(-1)[1],/Destino no editable/)
})
test('SC-08 · decal dirigido a nodo copiado reescribe la referencia interna',()=>{
 const f=fixture([original('a','A'),original('d','Decal',[1,0,0],null,{type:'decal',props:{targetId:'a',textureId:'tex-9'}})],['a','d']);f.copySelected()
 const made=f.pasteSelected(),a=made.find(o=>o.name==='A 2'),d=made.find(o=>o.type==='decal')
 assert.equal(d.props.targetId,a.id);assert.equal(d.props.textureId,'tex-9')
})
test('SC-09 · materiales/modelos/assets preservan IDs como recursos, sin crear datos enlazados de malla',()=>{
 const f=fixture([original('a','A',[0,0,0],null,{materialId:'mat-1',modelId:'model-1',props:{mesh:{v:[[1,2,3]],f:[]},image:'tex-2'}})],['a']);f.copySelected()
 const m=f.pasteSelected()[0];assert.equal(m.materialId,'mat-1');assert.equal(m.modelId,'model-1');assert.equal(m.props.image,'tex-2')
})
test('SC-10 · clipboard es una instantánea y no sigue posteriores cambios en el origen',()=>{
 const f=fixture();f.copySelected();f.getObject('a').props.mesh.v[0][0]=77
 const copy=f.pasteSelected()[0];assert.equal(copy.props.mesh.v[0][0],1)
})
test('SC-11 · pegar repetidamente genera distintos IDs y nombre único',()=>{
 const f=fixture();f.copySelected();const a=f.pasteSelected()[0];const b=f.pasteSelected()[0];assert.notEqual(a.id,b.id);assert.notEqual(a.name,b.name)
})
test('SC-12 · no permite pegar en otro proyecto (referencias a recursos)',()=>{
 const f=fixture();f.copySelected();f.store.project={id:'p2',objects:[]};assert.equal(f.canPasteSelected(),false);assert.equal(f.pasteSelected(),false)
})
test('SC-13 · bloquea operaciones en Play/Edit Mesh o proyecto bloqueado',()=>{
 const f=fixture();f.copySelected();f.store.editor.edit={};assert.equal(f.canPasteSelected(),false);assert.equal(f.pasteSelected(),false)
 f.store.editor.edit=null;f.store.locked=true;assert.equal(f.canPasteSelected(),false)
})
test('SC-14 · sin selección Copy no sobrescribe el clipboard previo',()=>{
 const f=fixture();f.copySelected();f.store.selectedIds=[];assert.equal(f.copySelected(),false);assert.equal(f.canPasteSelected(),true)
})
test('SC-15 · Ctrl+C/V están conectados y respetan campos editables',()=>{
 assert.match(keysSource,/t\.tagName === 'INPUT'/);assert.match(keysSource,/t\.isContentEditable/)
 assert.match(keysSource,/k === 'c'.*copySelected\(\)/);assert.match(keysSource,/k === 'v'.*pasteSelected\(\)/)
 assert.match(keysSource,/this\.edit && mod && \(k === 'c' \|\| k === 'v'\)/)
})
test('SC-16 · Ctrl+D sigue duplicando y Edit Mesh conserva Shift+D',()=>{
 assert.match(keysSource,/k === 'd'.*duplicateSelected\(\)/)
 assert.match(read('apps/authoring/mesh/session-input.js'),/case 'd': return op\('duplicate'\)/)
})
test('SC-17 · menús y paleta comparten el mismo Copy/Paste, sin ramas paralelas',()=>{
 assert.match(commandsSource,/add\('edit\.copy'/);assert.match(commandsSource,/add\('edit\.paste'/)
 assert.match(commandsSource,/'edit\.copy', 'edit\.paste', 'edit\.duplicate'/)
 assert.match(commandsSource,/label: 'Pegar'/)
})
test('SC-18 · colocación lateral no utiliza FOV, cursor ni posición de cámara',()=>{
 assert.match(placementSource,/lateralDirection\(\)/);assert.match(placementSource,/lateralPlacement\(/)
 assert.doesNotMatch(placementSource,/clipboardPlacePoint\(\)/)
})
test('SC-19 · pegar con orientación inválida rechaza sin alterar la escena',()=>{
 const f=fixture([original('a','A',[4,2,1])]);f.copySelected();f.editor.vp.camera.matrixWorld.elements[0]=NaN
 const before=norm(f.store.project.objects);assert.equal(f.pasteSelected(),false);assert.deepEqual(norm(f.store.project.objects),before)
})
test('SC-20 · selección final contiene solo raíces nuevas y una única confirmación',()=>{
 const f=fixture([original('a','G',[0,0,0],null,{type:'group'}),original('child','C',[2,0,0],'a')],['a']);f.copySelected();f.pasteSelected();assert.equal(f.store.selectedIds.length,1)
 assert.equal(f.store.selectedId,f.store.selectedIds[0]);assert.equal(f.log.filter(x=>Array.isArray(x)&&x[0]==='commit').length,1)
})

test('SC-21 · en reproducción el portapapeles no modifica la escena',()=>{
 const f=fixture();f.copySelected();f.store.play={on:true};assert.equal(f.canPasteSelected(),false)
 assert.equal(f.pasteSelected(),false)
})
test('SC-22 · sin selección el origen espacial capturado permanece aunque se mueva la cámara',()=>{
 const f=fixture([original('a','A',[8,3,12])]);f.copySelected();f.select();f.editor.vp.camera.matrixWorld.elements[12]=900
 const made=f.pasteSelected();assert.equal(made[0].parentId,null);assert.deepEqual(norm(made[0].position),[8,3,10])
})
test('SC-23 · pegar un StaticBody3D con TriMesh redirige el origen a la malla copiada',()=>{
 const b=original('b','Cuerpo',[0,0,0],null,{type:'staticbody3d',props:{friction:0.5,restitution:0}})
 const m=original('m','Malla',[0,0,0],'b')
 const s=original('s','Colisión',[0,0,0],'b',{type:'collisionshape3d',props:{shape:{type:'TriMeshShape3D',sourceId:'m'},disabled:false}})
 const f=fixture([b,m,s],['b'])
 assert.equal(f.copySelected(),true)
 const made=f.pasteSelected()
 const copyMesh=made.find(o=>o.type==='mesh'),copyShape=made.find(o=>o.type==='collisionshape3d')
 assert.equal(copyShape.props.shape.sourceId,copyMesh.id)
 assert.equal(f.getObject('s').props.shape.sourceId,'m')
 assert.equal(isTriMeshSource(f.store.project.objects,copyShape,copyMesh),true)
})

test('SC-24 · si falta el origen TriMesh al pegar se rechaza sin insertar parcialmente la copia',()=>{
 const b=original('b','Cuerpo',[0,0,0],null,{type:'staticbody3d',props:{friction:0.5,restitution:0}})
 const m=original('m','Malla',[0,0,0],'b')
 const s=original('s','Colisión',[0,0,0],'b',{type:'collisionshape3d',props:{shape:{type:'TriMeshShape3D',sourceId:'m'},disabled:false}})
 const f=fixture([b,m,s],['s'])
 assert.equal(f.copySelected(),true)
 f.select('b');f.store.project.objects=f.store.project.objects.filter(o=>o.id!=='m')
 const previous=f.store.project.objects.length
 assert.equal(f.pasteSelected(),false)
 assert.equal(f.store.project.objects.length,previous)
 assert(f.log.some(x=>Array.isArray(x)&&x[0]==='toast'))
})

test('SC-25 · pegar sin cambio de base conserva exactamente rotación y escala locales',()=>{
 const f=fixture([original('a','A',[1,2,3],null,{rotation:[0.123456789,23.123456789,-3.123456789],scale:[1.123456789,2.123456789,3.123456789]})]);f.copySelected();f.select();const copy=f.pasteSelected()[0];assert.deepEqual(norm(copy.rotation),norm(f.getObject('a').rotation));assert.deepEqual(norm(copy.scale),norm(f.getObject('a').scale));assert.deepEqual(norm(copy.position),[1,2,1])
})

test('SC-26 · duplicación congela un árbol y remapea conexiones internas',()=>{
 const f=fixture([original('a','A',[0,0,0],null,{type:'group'}),original('b','B',[1,0,0],'a'),original('c','C')],['a','b']);f.store.project.signalConnections=[{id:'s1',emitterId:'a',receiverId:'b',signal:'ready',method:'ready'},{id:'s2',emitterId:'a',receiverId:'c',signal:'ready',method:'ready'}]
 assert.equal(f.duplicateSelected(),true);assert.equal(f.store.project.objects.length,5);const copy=f.getObject(f.store.selectedId),child=f.store.project.objects.find(o=>o.parentId===copy.id);assert.equal(copy.parentId,'b');assert.equal(child.name,'B 2');const links=f.store.project.signalConnections;assert.equal(links.length,3);assert.equal(links[2].emitterId,copy.id);assert.equal(links[2].receiverId,child.id)
})
test('SC-27 · fallo al sincronizar revierte objetos, selección, señales e historial',()=>{
 const f=fixture();f.copySelected();const previous=norm(f.store.project);let calls=0;f.editor.syncAll=()=>{if(++calls===1)throw Error('Fallo de sincronización')};assert.equal(f.pasteSelected(),false);assert.deepEqual(norm(f.store.project),previous);assert.equal(f.store.selectedId,'a');assert.equal(f.log.filter(x=>x[0]==='commit').length,0)
})
test('SC-28 · nodo activo bloqueado o bajo ancestro bloqueado no recibe copias',()=>{
 const f=fixture([original('a','A'),original('p','P',[0,0,0],null,{locked:true}),original('b','B',[0,0,0],'p')]);f.copySelected();f.select('b');assert.equal(f.pasteSelected(),false);assert.equal(f.store.project.objects.length,3)
})
test('SC-29 · Node sin Transform desplaza su primera rama espacial sin añadirle Transform',()=>{
 const f=fixture([original('n','Node',[0,0,0],null,{type:'node',position:undefined,rotation:undefined,scale:undefined}),original('b','B',[1,0,0],'n')],['n']);assert.equal(f.duplicateSelected(),true);const root=f.getObject(f.store.selectedId);assert.equal(root.position,undefined);const child=f.store.project.objects.find(o=>o.parentId===root.id);assert.deepEqual(norm(child.position),[1,0,-2])
})
