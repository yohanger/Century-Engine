import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { fixture, mesh } from './fixtures/editor/scene-operation-harness.mjs'
const read = p => readFileSync(new URL('../'+p, import.meta.url),'utf8')
const normal = v => JSON.parse(JSON.stringify(v))
const near = (a,b) => { assert.equal(a.length,b.length); a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9,`${a} != ${b}`)) }
const source=read('apps/authoring/editor/placement.js').replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')
const methods=runInNewContext(source+'\n;placementMethods',{})
function placement(right=[1,0,0],origin=[0,3,0],back=[0,0,1]){
 const camera={updateWorldMatrix(){},matrixWorld:{elements:[...right,0,0,1,0,0,...back,0,...origin,1]}}
 return {...methods,vp:{camera}}
}
for(const [name,dir,expected] of [['+X',[1,.5,0],[1,0,0]],['-X',[-1,-.9,0],[-1,0,0]],['+Z',[0,0,1],[0,0,1]],['-Z',[0,0,-1],[0,0,-1]],['diagonal',[.5,0,.5],[Math.SQRT1_2,0,Math.SQRT1_2]]]){
 test('Dirección lateral '+name,()=>near(placement(dir).lateralDirection(),expected))
}
test('Eje derecho vertical: respaldo horizontal del eje de cámara',()=>near(placement([0,1,0],[0,0,0],[0,0,1]).lateralDirection(),[1,0,0]))
test('Cámara sin orientación válida rechaza la operación',()=>assert.throws(()=>placement([NaN,0,0]).lateralDirection(),/inválida/))
test('Sin geometría usa 2 m desde el nodo, conservando la altura de referencia',()=>near(placement().lateralPlacement([3,4,5],null,[10,7,9],null),[9,3,4]))
test('El tamaño pequeño no recibe la distancia universal de dos metros',()=>{const b={min:[-.1,-.1,-.1],max:[.1,.1,.1]};near(placement().lateralPlacement([0,0,0],b,[0,0,0],b),[.3,0,0])})
test('Árbol de gran tamaño conserva la separación de 0.10 m',()=>{const b={min:[-10,0,-3],max:[30,9,5]};near(placement().lateralPlacement([0,0,0],b,[0,0,0],b),[40.1,0,0])})
test('Pegado se ancla a los límites del destino, no a la cámara',()=>{const a={min:[-1,-1,-1],max:[1,1,1]},b={min:[95,3,16],max:[105,7,24]};near(placement().lateralPlacement([0,0,0],a,[100,5,20],b),[106.1,5,20])})
test('Mover la cámara sin rotarla no altera la colocación',()=>{const a={min:[-2,-1,-1],max:[2,1,1]};near(placement([1,0,0],[100,200,300]).lateralPlacement([0,0,0],a,[0,0,0],a),placement([1,0,0],[-500,0,2]).lateralPlacement([0,0,0],a,[0,0,0],a))})
test('Proyección diagonal conserva 0.10 m de separación',()=>{const b={min:[-1,-1,-2],max:[1,1,2]},p=placement([1,0,-1]);const d=p.lateralPlacement([0,0,0],b,[0,0,0],b);near([d[0]*Math.SQRT1_2-d[2]*Math.SQRT1_2],[6*Math.SQRT1_2+.1]);assert.equal(d[1],0)})
test('Duplicación consecutiva respeta destino activo y no multiplica el subárbol',()=>{const f=fixture([mesh('a',{position:[1,2,3],rotation:[12,34,56],scale:[2,3,4]})]);assert.equal(f.duplicateSelected(),true);const b=f.getObject(f.store.selectedId);assert.equal(b.parentId,'a');near(b.position,[0,0,-2]);near(b.rotation,[12,34,56]);near(b.scale,[2,3,4]);assert.equal(f.duplicateSelected(),true);const c=f.getObject(f.store.selectedId);assert.equal(c.parentId,b.id);assert.equal(f.store.project.objects.length,3)})
test('Raíces múltiples y padre-hijo: una captura, un desplazamiento y una confirmación',()=>{const f=fixture([mesh('g',{type:'group'}),mesh('c',{parentId:'g',position:[1,2,3]}),mesh('b',{position:[8,4,9]})],['g','c','b']);assert.equal(f.duplicateSelected(),true);assert.equal(f.store.project.objects.length,6);const [g,b]=f.store.selectedIds.map(f.getObject);assert.equal(g.parentId,'b');assert.equal(b.parentId,'b');near(f.store.project.objects.find(o=>o.parentId===g.id).position,[1,2,3]);assert.equal(f.logs.filter(x=>x[0]==='commit').length,1)})
test('Padre singular rechaza antes de publicar',()=>{const f=fixture([mesh('p',{type:'node3d',scale:[0,1,1]})]);f.select('p');assert.equal(f.duplicateSelected(),false);assert.equal(f.store.project.objects.length,1);assert.match(f.logs.at(-1)[1],/no invertible/)})
test('Alt+D conserva geometría compartida y padre activo',()=>{const f=fixture();const [b]=f.linkedDuplicateSelected();assert.equal(b.parentId,'a');assert.ok(b.props.meshRef);assert.equal(b.props.meshRef,f.getObject('a').props.meshRef);assert.equal(f.store.project.meshes.length,1)})
