// LF-POST-S01-G002 · volúmenes espaciales, blending, prioridad, cámara y compatibilidad.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { influence, volumeRender, renderChanged } from '../engine/runtime/render/postvolumes.js'
import { PROFILE_EFFECTS } from '../engine/runtime/render/profiles.js'
import { profileMethods } from '../engine/runtime/events/play-profile.js'
import { environmentMethods as editorProfiles } from '../apps/authoring/editor/environment.js'

const source = (p) => readFileSync(new URL('../'+p, import.meta.url), 'utf8')
import * as THREE from 'three'
import { postVolumeSpace, postVolumeInfluence } from '../engine/runtime/render/postvolume-space.js'
const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), q=new THREE.Quaternion()
const render = Object.fromEntries(PROFILE_EFFECTS.flatMap(e=>e.params.map(p=>[p.key,p.def])))
const profiles=[{ id:'red', name:'Rojo.post', fx:{color:{on:true,saturation:0.2,contrast:1.3}} },{id:'blue',name:'Azul.profile',fx:{color:{on:true,saturation:0.8,contrast:1.7}}}]
const obj=(id='a',over={})=>({id,type:'postvolume',visible:true,props:{enabled:true,shape:'box',profile:'red',priority:0,weight:1,blendDistance:2,blendTime:0.6,...over}})
const node=(pos=v(),size=v(4,4,4),quat=q)=>{
  const scene=new THREE.Group(),root=new THREE.Group(),visual=new THREE.Group()
  scene.add(root);root.add(visual);root.userData.visual=visual;visual.position.copy(pos);visual.scale.copy(size);visual.quaternion.copy(quat);return root
}
const camera=(pos=v())=>{const c=new THREE.PerspectiveCamera();c.position.copy(pos);return c}
const result=(objects,nodes,camera0=camera())=>volumeRender(render,objects,nodes,camera0,profiles)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4, `${a} ≠ ${b}`)

test('la vista previa y Play arrancan con el mismo perfil y volumen desde la cámara del juego', () => {
  const volume=obj('a',{blendTime:4,weight:.6}), nodes=new Map([['a',node()]])
  const project={objects:[volume],profiles}
  const gameCamera=camera()
  gameCamera.userData.gamePreviewProfile='blue'
  const vp={dom:{width:640,height:480},camera:camera(v(50,0,0)),drawEditorPreview(){},
    pipeline:{requestedConfig:render,configureLive(config){this.requestedConfig=config}}}
  const editor={...editorProfiles,host:{project},getGamePreviewCamera:()=>gameCamera,baseRender:()=>render,
    resources:{},vp,nodes,edit:{objId:'a'}}
  editor._postVolumeEditorTick(0)
  const preview=vp.pipeline.requestedConfig
  assert.equal(preview.saturation < .8,true)
  const play={...profileMethods,project,ed:{nodes},cam:gameCamera,vp,_gfxRender:()=>render}
  play._profInit()
  play._profCamera('blue',0)
  play._profVolumesTick(0,true)
  assert.deepEqual(vp.pipeline.requestedConfig,preview)
})

test('El perfil global conserva peso y prioridad fuera de la forma, incluso con overrides de Timeline', () => {
  const volume = obj('global', { unbound: true, weight: 0.5 })
  const root = node(), nodes = new Map([['global', root]])
  const outside = camera(v(200, 300, -100))
  near(result([volume], nodes, outside).render.saturation, (render.saturation + 0.2) / 2)
  root.userData.timelinePostProps = { unbound: false }
  assert.equal(result([volume], nodes, outside).active, false)
  assert.equal(volume.props.unbound, true)
  delete root.userData.timelinePostProps
  const upper = obj('upper', { profile: 'blue', priority: 2, unbound: true })
  nodes.set('upper', node())
  near(result([upper, volume], nodes, outside).render.saturation, 0.8)
})

test('PV-01 · interior de una caja aplica el peso completo',()=>near(influence(v(),v(),q,v(4,4,4),{shape:'box',weight:1}),1))
test('PV-02 · fuera de caja sin margen = cero',()=>near(influence(v(4,0,0),v(),q,v(4,4,4),{blendDistance:0}),0))
test('PV-03 · punto a mitad del margen interior tiene mezcla 0.5',()=>near(influence(v(1.5,0,0),v(),q,v(4,4,4),{blendDistance:1}),0.5))
test('PV-04 · borde exterior termina en cero',()=>near(influence(v(4,0,0),v(),q,v(4,4,4),{blendDistance:2}),0))
test('PV-05 · peso se limita al intervalo 0..1',()=>near(influence(v(),v(),q,v(4,4,4),{weight:99}),1))
test('PV-06 · peso cero desactiva influencia',()=>near(influence(v(),v(),q,v(4,4,4),{weight:0}),0))
test('PV-07 · esfera interior por escala mayor',()=>near(influence(v(1,0,0),v(),q,v(4,2,2),{shape:'sphere',blendDistance:1}),1))
test('PV-08 · esfera exterior no aplica mezcla',()=>near(influence(v(3,0,0),v(),q,v(4,2,2),{shape:'sphere',blendDistance:2}),0))
test('PV-09 · rotación de caja respeta la dirección del eje',()=>{const r=new THREE.Quaternion(0,Math.SQRT1_2,0,Math.SQRT1_2);near(influence(v(0,0,3),v(),r,v(8,2,2),{shape:'box',blendDistance:0}),1);near(influence(v(3,0,0),v(),r,v(8,2,2),{shape:'box',blendDistance:0}),0)})
test('PV-10 · volumen desplazado mide desde su centro',()=>near(influence(v(11.5,0,0),v(10,0,0),q,v(4,4,4),{blendDistance:1}),0.5))
test('PV-11 · no hay objetos: no se altera render',()=>{const r=result([],new Map());assert.equal(r.active,false);assert.equal(r.render,render)})
test('PV-12 · sin cámara activa no crea influencia',()=>assert.equal(volumeRender(render,[obj()],new Map(),null,profiles).active,false))
test('PV-13 · perfil inexistente no sustituye render',()=>assert.equal(result([obj('a',{profile:'missing'})],new Map([['a',node()]])).active,false))
test('PV-14 · volumen desactivado se ignora',()=>assert.equal(result([obj('a',{enabled:false})],new Map([['a',node()]])).active,false))
test('PV-15 · volumen oculto se ignora',()=>{const a=obj();a.visible=false;assert.equal(result([a],new Map([['a',node()]])).active,false)})
test('PV-16 · volumen fuera de escena se ignora',()=>{const n=node();n.parent=null;assert.equal(result([obj()],new Map([['a',n]])).active,false)})
test('PV-17 · se aplica efecto existente de un .post',()=>near(result([obj()],new Map([['a',node()]])).render.saturation,0.2))
test('PV-18 · la mitad del peso mezcla contra Render',()=>near(result([obj('a',{weight:0.5})],new Map([['a',node()]])).render.saturation,(render.saturation+0.2)/2))
test('PV-19 · mayor prioridad domina en superposición',()=>{const a=obj('a',{profile:'red',priority:2}),b=obj('b',{profile:'blue',priority:20});near(result([a,b],new Map([['a',node()],['b',node()]])).render.saturation,0.8)})
test('PV-20 · la prioridad no depende del orden de nodos',()=>{const a=obj('a',{priority:2}),b=obj('b',{profile:'blue',priority:20});const nodes=new Map([['a',node()],['b',node()]]);assert.deepEqual(result([a,b],nodes).render,result([b,a],nodes).render)})
test('PV-21 · empate se decide por id, no por orden de los datos',()=>{const a=obj('a',{profile:'red'}),b=obj('b',{profile:'blue'});const nodes=new Map([['a',node()],['b',node()]]);near(result([b,a],nodes).render.saturation,0.8)})
test('PV-22 · .profile anterior funciona en volumen',()=>near(result([obj('a',{profile:'blue'})],new Map([['a',node()]])).render.saturation,0.8))
test('PV-23 · tiempo del volumen más prioritario',()=>near(result([obj('a',{blendTime:0.2}),obj('b',{priority:5,blendTime:2})],new Map([['a',node()],['b',node()]])).duration,2))
test('PV-24 · renderChanged evita repetir los ajustes idénticos',()=>{assert.equal(renderChanged(render,{...render}),false);assert.equal(renderChanged(render,{...render,bloom:render.bloom+0.1}),true)})
test('PV-25 · sin objeto físico no se consultan colisiones Jolt',()=>{const s=source('engine/runtime/render/postvolumes.js');assert.doesNotMatch(s,/JoltWorld|physicsStep|raycast|new Jolt/);assert.match(source('engine/runtime/nodes/postvolume.js'),/collision: false/)})
test('PV-26 · nodo inscrito en menú Añadir e Inspector',()=>{assert.match(source('engine/runtime/nodes/index.js'),/postvolume\.js/);assert.match(source('apps/editor/ui/components/Inspector.vue'),/post-volume-panel/);assert.match(source('apps/editor/ui/components/Icon.vue'),/postvolume:/)})
test('PV-27 · el Inspector permite todos los parámetros de mezcla',()=>{const s=source('apps/editor/ui/components/Inspector.vue');for(const k of ['blendDistance','blendTime','priority','enabled','ProfileSlot','shape','weight'])assert.match(s,new RegExp(k))})
test('PV-28 · runtime consulta volúmenes después de resolver la cámara efectiva',()=>{const s=source('engine/runtime/events/play-controls.js');assert.ok(s.indexOf('this._profVolumesTick(dt)')>s.indexOf('this._cameraFrame(cam)'))})
test('PV-29 · Play esconde el gizmo sin ocultar el volumen',()=>assert.match(source('engine/runtime/events/play.js'),/o\.type === 'postvolume'\) \{ const v = node\.userData\.visual/))
test('PV-30 · editor comparte exactamente el resolvedor de volumen',()=>{const s=source('apps/authoring/editor/environment.js');assert.match(s,/volumeRender\(/);assert.match(source('apps/authoring/editor.js'),/_postVolumeEditorTick\(dt\)/)})
test('PV-31 · script explícito prevalece sobre volúmenes',()=>{const calls=[],vp={calls,pipeline:{configureLive(r){calls.push(r)}}};const inst={vp,project:{objects:[obj()],profiles},ed:{nodes:new Map([['a',node()]])},cam:camera(),_gfxRender:()=>render,gameMode:null,...profileMethods};inst._profInit();inst._profSet('blue',0);inst._profVolumesTick(1);near(vp.calls.at(-1).saturation,0.8)})
test('PV-32 · clear vuelve a la mezcla espacial',()=>{const calls=[],vp={calls,pipeline:{configureLive(r){calls.push(r)}}};const inst={vp,project:{objects:[obj('a')],profiles},ed:{nodes:new Map([['a',node()]])},cam:camera(),_gfxRender:()=>render,gameMode:null,...profileMethods};inst.project.objects=[obj('a',{blendTime:0})];inst._profInit();inst._profSet('blue',0);inst._profVolumesTick(1);inst._profSet('',0);inst._profVolumesTick(1);near(vp.calls.at(-1).saturation,0.2)})
test('PV-33 · se conserva el render original sin mutaciones',()=>{const copy={...render};result([obj()],new Map([['a',node()]]));assert.deepEqual(render,copy)})
test('PV-34 · los nodos no participan en horneado ni prefab graphic',()=>{assert.match(source('engine/runtime/nodes/prefab-graphic.js'),/'postvolume'/)})
test('PV-35 · sin volúmenes el runtime no interpola ni reconstruye passes extras',()=>{const s=source('engine/runtime/events/play-profile.js');assert.match(s,/renderChanged\(P\.display, render\)/);assert.match(s,/vp\.pipeline\.configureLive\(render\)/)})

test('PV-36 · un padre oculto anula el volumen',()=>{const n=node();n.parent.visible=false;assert.equal(result([obj()],new Map([['a',n]])).active,false)})
test('PV-37 · entrada temporal interpolada sin saltar al destino',()=>{const calls=[],vp={calls,pipeline:{configureLive(r){calls.push(r)}}};const inst={vp,project:{objects:[obj('a',{blendTime:2})],profiles},ed:{nodes:new Map([['a',node()]])},cam:camera(),_gfxRender:()=>render,gameMode:null,...profileMethods};inst._profInit();inst._profVolumesTick(0.1);const value=vp.calls.at(-1).saturation;assert.ok(value<render.saturation&&value>0.2)})
test('PV-38 · salida temporal continúa varios fotogramas',()=>{const calls=[],vp={calls,pipeline:{configureLive(r){calls.push(r)}}};const c=camera();const inst={vp,project:{objects:[obj('a',{blendTime:2})],profiles},ed:{nodes:new Map([['a',node()]])},cam:c,_gfxRender:()=>render,gameMode:null,...profileMethods};inst._profInit();inst._profVolumesTick(2);c.position.x=100;inst._profVolumesTick(0.1);const out=vp.calls.at(-1).saturation;assert.ok(out>0.2&&out<render.saturation);inst._profVolumesTick(0.1);assert.ok(vp.calls.at(-1).saturation>out)})
test('PV-39 · cambio de cámara cambia la influencia espacial',()=>{const a=obj('a',{blendTime:0});const nodes=new Map([['a',node()]]);assert.equal(result([a],nodes,camera(v(100,0,0))).active,false);assert.equal(result([a],nodes,camera(v(0,0,0))).active,true)})

test('PV-40 · borde de caja cero, núcleo pleno, salida simétrica e instantánea',()=>{
  const p={blendMode:'spatial',blendDistance:2}, size=v(10,8,6)
  const samples=[-6,-5,-4,-3,0,3,4,5,6].map(x=>influence(v(x,0,0),v(),q,size,p))
  samples.forEach((n,i)=>near(n,[0,0,.5,1,1,1,.5,0,0][i]));near(influence(v(4.99,0,0),v(),q,size,{...p,blendMode:'instant'}),1)
})
test('PV-41 · límites editados bajo escala no uniforme, rotación y padre',()=>{
  const root=node(v(),v(8,4,6));root.parent.scale.set(2,1,1);root.rotation.y=.7;root.position.set(3,2,1)
  const o=obj('a',{blendDistance:.5,volumeBounds:[-.5,-.5,-.5,.75,.5,.5]});const sp=postVolumeSpace(root.userData.visual,o)
  const x=.5-.25*sp.norms[0], world=v(x,0,0).applyMatrix4(sp.matrix)
  near(postVolumeInfluence(world,sp,o.props),.5)
  near(postVolumeInfluence(v(.5+.001,0,0).applyMatrix4(sp.matrix),sp,o.props),0)
  assert.ok(sp.innerScale.every(x=>x>0&&x<1));near(postVolumeInfluence(v(sp.innerScale[0]/2,0,0).applyMatrix4(sp.matrix),sp,o.props),1)
})
test('PV-42 · distancia excesiva conserva núcleo positivo; esfera usa radio mundial',()=>{
  const root=node(v(),v(4,2,1));root.parent.scale.set(2,1,1)
  const o=obj('a',{shape:'sphere',blendDistance:100});const sp=postVolumeSpace(root.userData.visual,o)
  near(sp.maxDistance,3.996);assert.ok(sp.innerScale.every(n=>n>0));near(postVolumeInfluence(v(),sp,o.props),1);near(postVolumeInfluence(v(4.01,0,0),sp,o.props),0)
})
test('PV-43 · suavizado temporal por peso es independiente de los intervalos de frame',()=>{
  const objects=[obj('a',{blendTime:1})],nodes=new Map([['a',node()]]),c=camera(),a=new Map(),b=new Map()
  const one=volumeRender(render,objects,nodes,c,profiles,a,.5)
  let many;for(let i=0;i<5;i++)many=volumeRender(render,objects,nodes,c,profiles,b,.1)
  near(one.render.saturation,many.render.saturation)
  c.position.x=100;const out=volumeRender(render,objects,nodes,c,profiles,a,.5);assert.ok(out.render.saturation>one.render.saturation)
  const end=volumeRender(render,objects,nodes,c,profiles,a,10);assert.equal(end.active,false);assert.equal(end.render,render)
})
test('PV-44 · guía interior coincide con superficie de peso completo y no participa en picking',async()=>{
  const {createPostInnerGuide,syncPostGuide}=await import('../engine/runtime/render/postvolume-space.js')
  const root=node(v(),v(8,6,10)),visual=root.userData.visual,o=obj('a',{blendDistance:2}),space=postVolumeSpace(visual,o),guide=createPostInnerGuide('#cb77e8');visual.add(guide);syncPostGuide(guide,visual,space,o.props);guide.updateWorldMatrix(true,false)
  near(postVolumeInfluence(v(.5,0,0).applyMatrix4(guide.matrixWorld),space,o.props),1);assert.ok(guide.visible&&guide.userData.helper);const hits=[];guide.raycast({},hits);assert.equal(hits.length,0)
  syncPostGuide(guide,visual,postVolumeSpace(visual,{props:{...o.props,blendMode:'instant'}}),{...o.props,blendMode:'instant'});assert.equal(guide.visible,false);guide.geometry.dispose();guide.material.dispose()
})
