import * as THREE from 'three';
import { ThreeLightmapAdapter } from '../../adapters/three/ThreeLightmapAdapter.js';
import { CenturyRadiance, WebGL2Backend, bakeSettings, type WorkerEndpoint } from '../../src/index.js';
type Check=(name:string,pass:boolean,detail:string)=>void;
export async function lightmapsQA(check:Check):Promise<void>{
  const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(32,32,false);renderer.toneMapping=THREE.NoToneMapping;
  const target=new THREE.WebGLRenderTarget(32,32),scene=new THREE.Scene(),geometry=new THREE.PlaneGeometry(2,2),material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0});
  const mesh=new THREE.Mesh(geometry,material);scene.add(mesh);const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);camera.position.z=4;camera.lookAt(0,0,0);scene.updateMatrixWorld(true);
  const gl=renderer.getContext() as WebGL2RenderingContext;
  const module=new CenturyRadiance(new WebGL2Backend(gl),{workerFactory:()=>new Worker(new URL('../../src/workers/RadianceWorker.ts',import.meta.url),{type:'module'}) as unknown as WorkerEndpoint});
  const adapter=new ThreeLightmapAdapter(module.lightmaps,[mesh],renderer.capabilities.maxTextureSize);
  const pixels=new Uint8Array(32*32*4);
  const draw=()=>{renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,32,32,pixels);renderer.setRenderTarget(null);return pixels[4*(16*32+16)]!;};
  try{
    await module.initialize();const pos=geometry.getAttribute('position'),positions=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++)positions.set([pos.getX(i),pos.getY(i),pos.getZ(i)],i*3);module.scene.setGeometry('g',{positions,...(geometry.index?{indices:geometry.index.array}:{})});module.scene.setMaterial('m',{color:[1,1,1],roughness:1,metalness:0});module.scene.setPrimitive({id:mesh.uuid,geometryId:'g',materialId:'m',transform:mesh.matrixWorld.elements,mobility:'Static'});
    const bake=await module.lightmaps.build(bakeSettings('Preview',{rays:1,bounces:0}),{texelsPerEdge:4,maxAtlasSize:64,maxTexels:4096});
    check('lightmap-worker-atlas',module.lightmaps.diagnostics().valid&&bake.coveredTexels===20,'actual Worker texel bake');
    const dark=draw();adapter.sync('indirect',1);const darkWithMap=draw();check('lightmap-dark-no-energy',dark===0&&darkWithMap===0&&adapter.diagnostics().boundMeshes===1,`${dark}/${darkWithMap}`);
    // Constant irradiance fixture isolates the native lightmap shader from Monte Carlo variance.
    const fixture={...bake,direct:bake.direct.map((v,i)=>i%4===3?v:bake.direct[i-i%4+3]===1?2:0),indirect:bake.indirect.map((v,i)=>i%4===3?v:bake.indirect[i-i%4+3]===1?Math.PI*.25:0)};
    await module.lightmaps.importResult(JSON.stringify(fixture));adapter.sync('indirect',1);const lit=draw();check('lightmap-pbr-pixel',lit>0&&adapter.diagnostics().lastError===null,`pixel red=${lit}`);
    // The native indirect channel should apply Lambertian irradiance; direct-debug is not hybrid lighting.
    check('lightmap-native-energy',Math.abs(lit-64)<=5,`linear target expected ~64; got ${lit}`);
    check('lightmap-original-uv-preserved',mesh.geometry!==geometry&&mesh.geometry.getAttribute('uv').count===mesh.geometry.getAttribute('position').count&&geometry.getAttribute('uv1')===undefined,'original geometry unchanged');
    adapter.sync('off',1);check('lightmap-off-restores',mesh.geometry===geometry&&mesh.material===material&&draw()===dark,'original bindings restored');
    adapter.sync('indirect',2);check('lightmap-generation-rebind',adapter.diagnostics().boundMeshes===1&&draw()===lit,'generation change recreated texture');
    module.scene.updateTransform(mesh.uuid,[1,0,0,0,0,1,0,0,0,0,1,0,1,0,0,1]);adapter.sync('indirect',2);check('lightmap-stale-unbind',mesh.geometry===geometry&&mesh.material===material&&!adapter.diagnostics().textureResident,'stale atlas not consumed');
  }finally{adapter.dispose();module.dispose();target.dispose();geometry.dispose();material.dispose();renderer.dispose();}
}
