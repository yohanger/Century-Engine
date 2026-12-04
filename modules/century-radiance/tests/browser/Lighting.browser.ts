import * as THREE from 'three';
import { ThreeLightingAdapter } from '../../adapters/three/ThreeLightingAdapter.js';
import { LightRegistry, SceneRegistry, ShadowManager, shadowProfiles, type LightDescriptor } from '../../src/index.js';

type Check=(name:string,pass:boolean,detail:string)=>void;
export function lightingQA(check:Check):void {
  const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(96,96,false);
  const scene=new THREE.Scene(),registry=new SceneRegistry(),lights=new LightRegistry(),shadows=new ShadowManager(lights,registry);
  const target=new THREE.WebGLRenderTarget(96,96),geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
  const floor=new THREE.Mesh(geometry,material),block=new THREE.Mesh(geometry,material);floor.scale.set(8,.2,8);floor.position.y=-.1;block.scale.set(1.5,2,1.5);block.position.y=1;floor.receiveShadow=true;block.castShadow=true;block.receiveShadow=true;scene.add(floor,block);scene.updateMatrixWorld(true);
  const pos=geometry.getAttribute('position'),vertices=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++)vertices.set([pos.getX(i),pos.getY(i),pos.getZ(i)],i*3);
  registry.setGeometry('box',{positions:vertices,...(geometry.index?{indices:geometry.index.array}:{})});registry.setMaterial('m',{color:[1,1,1],roughness:1,metalness:0});
  for(const [id,mesh] of [['floor',floor],['block',block]] as const)registry.setPrimitive({id,geometryId:'box',materialId:'m',transform:mesh.matrixWorld.elements,mobility:id==='block'?'Movable':'Static'});
  const sun:LightDescriptor={id:'sun',kind:'Directional',mobility:'Stationary',position:[3,6,4],direction:[-3,-6,-4],color:[1,1,1],intensity:2,range:12,innerAngle:.2,outerAngle:.5,enabled:true,castShadow:true,shadowExtent:6,shadowBias:-.0001,shadowNormalBias:.01,priority:3};
  const adapter=new ThreeLightingAdapter(lights,shadows,scene,renderer),camera=new THREE.PerspectiveCamera(48,1,.1,50);camera.position.set(5,6,8);camera.lookAt(0,.5,0);camera.updateMatrixWorld(true);
  const pixels=new Uint8Array(96*96*4);
  const draw=()=>{adapter.sync(1);renderer.setRenderTarget(target);renderer.render(scene,camera);adapter.afterRender();renderer.readRenderTargetPixels(target,0,0,96,96,pixels);renderer.setRenderTarget(null);return pixels.reduce((n,v,i)=>n+(i%4===3?0:v),0);};
  try{
    lights.set(sun);shadows.setEnabled(false);const unshadowed=draw();shadows.setEnabled(true);const shadowed=draw();const submitted=shadows.diagnostics().submitted;
    check('lighting-pixel-shadow',unshadowed>shadowed&&shadowed>0,`RGB sum off=${unshadowed}, on=${shadowed}`);
    check('lighting-native-submission',submitted===1&&adapter.diagnostics().shadowTargets===1,'Native target and observed submission');
    draw();check('lighting-cached-shadow',shadows.diagnostics().submitted===submitted,'Stable shadow reused');
    lights.set({...sun,color:[.8,.8,.8],intensity:1.5});draw();check('lighting-optical-no-rebuild',shadows.diagnostics().submitted===submitted,'Color and intensity do not rebuild');
    block.position.x=2;block.updateMatrixWorld(true);registry.updateTransform('block',block.matrixWorld.elements);draw();check('lighting-moved-occluder',shadows.diagnostics().submitted===submitted+1,'Moved geometry updates native shadow');
    lights.set({...sun,id:'point',kind:'Point',position:[2,3,0],priority:2});lights.set({...sun,id:'spot',kind:'Spot',position:[0,3,2],priority:1});shadows.setBudget(shadowProfiles.Balanced);draw();
    const point=adapter.object('point'),spot=adapter.object('spot');check('lighting-native-types',adapter.object('sun') instanceof THREE.DirectionalLight&&point instanceof THREE.PointLight&&spot instanceof THREE.SpotLight&&spot.angle===sun.outerAngle&&point.distance===sun.range,'Three native lights and mapped parameters');
    check('lighting-budget-native-targets',shadows.diagnostics().faces===8&&adapter.diagnostics().shadowTargets===3,'3 maps, 8 shadow views');
    lights.setEnabled(false);const dark=draw();check('lighting-direct-off',dark<shadowed*.05&&adapter.diagnostics().shadowTargets===0,'Direct disabled and shadow targets released');
    lights.setEnabled(true);lights.remove('point');draw();check('lighting-remove-provider',adapter.object('point')===undefined&&adapter.diagnostics().nativeLights===2,'Removed native light and target');
    lights.set({...sun,enabled:false});lights.set({...sun,id:'spot',kind:'Spot',enabled:false});
    lights.set({...sun,id:'point',kind:'Point',position:[2,3,0],intensity:2,range:0,decay:2,shadowNear:.1,shadowFar:20,castShadow:false});
    const square=draw();lights.set({...lights.get('point')!,decay:1});const linear=draw();const authoredPoint=adapter.object('point');
    check('lighting-native-unbounded-attenuation',authoredPoint instanceof THREE.PointLight&&authoredPoint.distance===0&&authoredPoint.decay===1&&authoredPoint.shadow.camera.near===.1&&authoredPoint.shadow.camera.far===20&&linear>square&&square>0,`RGB square=${square}, linear=${linear}`);
    adapter.dispose();let count=0;scene.traverse(o=>{if(o instanceof THREE.Light)count++;});check('lighting-dispose',count===0&&adapter.diagnostics().shadowTargets===0&&renderer.shadowMap.autoUpdate,'No owned direct lights or maps remain');
    const parent=new THREE.Group();
    parent.position.set(2,0,1);
    const emitter=new THREE.SpotLight(0xabcdea,7,14,0.65,0.2,1);
    const auxiliary=new THREE.PointLight(0x202020,1);
    parent.add(emitter,emitter.target);scene.add(parent,auxiliary);
    emitter.position.set(0,3,0);emitter.target.position.set(0,0,-1);
    const cookie=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);
    cookie.needsUpdate=true;emitter.map=cookie;
    emitter.castShadow=true;
    renderer.shadowMap.enabled=true;
    renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);
    const hostShadowMap=emitter.shadow.map;
    lights.remove('sun');lights.remove('point');
    lights.set({...sun,id:'spot',kind:'Spot',mobility:'Movable',position:[2,3,1],range:14,decay:1,castShadow:false});
    const adopted=new ThreeLightingAdapter(lights,shadows,scene,renderer,id=>id==='spot'?emitter:undefined);
    try{
      try{
        adopted.sync(1);
        renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);
        adopted.afterRender();
        check('lighting-adopts-native-emitter',adopted.object('spot')===emitter&&emitter.parent===parent&&emitter.target.parent===parent&&emitter.map===cookie&&emitter.intensity===7&&emitter.distance===14&&emitter.decay===1&&auxiliary.visible&&renderer.getContext().getError()===0,'Identity, transform hierarchy, cookie, units and auxiliary contribution');
        lights.setEnabled(false);adopted.sync(1);
        check('lighting-adopted-direct-switch',!emitter.visible&&auxiliary.visible,'Only the adopted emitter follows the registry policy');
      }finally{adopted.dispose();}
      check('lighting-adopted-dispose-restores-host',!!hostShadowMap&&emitter.shadow.map===hostShadowMap&&emitter.castShadow&&emitter.parent===parent&&emitter.target.parent===parent&&emitter.visible&&renderer.shadowMap.autoUpdate,'Borrowed objects and shadow map restored');
    }finally{cookie.dispose();emitter.dispose();auxiliary.dispose();}
    scene.remove(parent,auxiliary);
    lights.setEnabled(true);lights.remove('spot');lights.set(sun);shadows.setEnabled(true);shadows.setBudget(shadowProfiles.Compatibility);
    const readPixels=()=>{renderer.setRenderTarget(target);try{renderer.render(scene,camera);const image=new Uint8Array(96*96*4);renderer.readRenderTargetPixels(target,0,0,96,96,image);return image;}finally{renderer.setRenderTarget(null);}};
    const poses=[1,.35,-.15,1];
    const move=(y:number)=>{block.position.set(0,y,0);block.updateMatrixWorld(true);registry.updateTransform('block',block.matrixWorld.elements);};
    const reference=new ThreeLightingAdapter(lights,shadows,scene,renderer);
    let nativeSun:THREE.DirectionalLight;
    const referenceImages:Uint8Array[]=[];
    try{
      for(const y of poses){move(y);reference.sync(1);referenceImages.push(readPixels());reference.afterRender();}
      const light=reference.object('sun');if(!(light instanceof THREE.DirectionalLight))throw new Error('Missing reference directional emitter');
      nativeSun=light.clone();nativeSun.target.position.copy(light.target.position);
    }finally{reference.dispose();}
    nativeSun.shadow.bias=-.004;nativeSun.shadow.normalBias=.4;nativeSun.shadow.camera.left=-60;nativeSun.shadow.camera.right=60;nativeSun.shadow.camera.near=.5;nativeSun.shadow.camera.far=250;nativeSun.shadow.camera.updateProjectionMatrix();
    scene.add(nativeSun,nativeSun.target);
    const borrowedSun=new ThreeLightingAdapter(lights,shadows,scene,renderer,id=>id==='sun'?nativeSun:undefined);
    try{
      const comparisons:number[]=[];
      for(let i=0;i<poses.length;i++){
        move(poses[i]!);const actual=borrowedSun.renderBorrowed(['sun'],readPixels,1),expected=referenceImages[i]!;
        let max=0;for(let j=0;j<actual.length;j++)max=Math.max(max,Math.abs(actual[j]!-expected[j]!));comparisons.push(max);
      }
      check('lighting-borrowed-directional-projection',nativeSun.shadow.bias===sun.shadowBias&&nativeSun.shadow.normalBias===sun.shadowNormalBias&&nativeSun.shadow.camera.right===sun.shadowExtent&&nativeSun.shadow.camera.left===-sun.shadowExtent&&nativeSun.shadow.camera.far===sun.shadowExtent*4&&renderer.shadowMap.type===THREE.PCFShadowMap,'Same descriptor controls the native directional emitter and PCF');
      check('lighting-borrowed-directional-intersection-parity',comparisons.every(v=>v<=1)&&renderer.getContext().getError()===0,`Maximum 8-bit difference at each intersection pose: ${comparisons.join(',')}`);
      const submitted=shadows.submittedCount;const stable=borrowedSun.renderBorrowed(['sun'],readPixels,1);const expected=referenceImages.at(-1)!;
      check('lighting-borrowed-directional-stability',shadows.submittedCount===submitted&&stable.every((value,i)=>Math.abs(value-expected[i]!)<=1),'Stable map and pixels after returning from intersection');
      shadows.setEnabled(false);const unshadowed=borrowedSun.renderBorrowed(['sun'],readPixels,1);
      check('lighting-borrowed-directional-real-shadow',unshadowed.some((v,i)=>i%4!==3&&v>stable[i]!+4),'Directional map changes actual receiver pixels');
    }finally{borrowedSun.dispose();scene.remove(nativeSun,nativeSun.target);nativeSun.dispose();}
  }finally{adapter.dispose();target.dispose();geometry.dispose();material.dispose();renderer.dispose();registry.dispose();lights.dispose();}
}
