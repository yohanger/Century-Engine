import * as THREE from 'three';
import { hasStaticDiffuse, hasStationaryVisibility, patchStaticDiffuse, type StaticDiffuseMask } from './StaticDiffuseComposition.js';
import type { LightmapRegistry, LightmapResult, TriangleUV } from '../../src/index.js';

import { materialsOf, mapSlots, disposeSlots, type PBRMesh as Mesh, type PBRSlots } from './MaterialSlots.js';
interface Binding { mesh:Mesh; originalGeometry:THREE.BufferGeometry; originalMaterial:PBRSlots; geometry:THREE.BufferGeometry; material:PBRSlots }
export interface StationaryShadowCoverage {readonly lightIds:ReadonlySet<string>;readonly receivers:ReadonlySet<THREE.Object3D>;}
export type LightmapView = 'off'|'indirect'|'hybrid'|'direct-debug'|'indirect-debug';

const sourceMaterials=new WeakMap<THREE.MeshStandardMaterial,THREE.MeshStandardMaterial>();
// Reflection archives track the authored shader, not the transient lightmap program.
export function lightmapSourceMaterial(material:THREE.MeshStandardMaterial):THREE.MeshStandardMaterial {
  return sourceMaterials.get(material)??material;
}

// Three.js owns the PBR diffuse response. The atlas contains irradiance, not albedo or emitted radiance.
export class ThreeLightmapAdapter {
  private bindings:Binding[]=[];
  private texture:THREE.DataTexture|null=null;
  private directTexture:THREE.DataTexture|null=null;
  private stationaryTexture:THREE.DataTexture|null=null;
  private stationaryLightIds=new Set<string>();
  private composition='off';
  private key='';
  private error:string|null=null;
  constructor(private readonly registry:LightmapRegistry,private readonly meshes:readonly Mesh[],private readonly maxTextureSize:number,private readonly identify?:(mesh:Mesh)=>string){}
  private identity(mesh:Mesh):string {return this.identify?.(mesh)??(typeof mesh.userData.radiancePrimitiveId==='string'?mesh.userData.radiancePrimitiveId:mesh.uuid);}
  private detach():void {
    for(const b of this.bindings){
      if(b.mesh.geometry===b.geometry)b.mesh.geometry=b.originalGeometry;
      if(b.mesh.material===b.material)b.mesh.material=b.originalMaterial;
    }
  }
  private clear():void {
    this.detach();
    for(const b of this.bindings){b.geometry.dispose();disposeSlots(b.material);}
    this.bindings=[];this.texture?.dispose();this.texture=null;this.directTexture?.dispose();this.directTexture=null;this.stationaryTexture?.dispose();this.stationaryTexture=null;this.stationaryLightIds.clear();this.composition='off';
  }
  render<T>(mode:LightmapView,generation:number,draw:()=>T,plan?:()=>StaticDiffuseMask):T {
    if(this.bindings.some(({mesh,originalGeometry,originalMaterial})=>mesh.geometry!==originalGeometry||mesh.material!==originalMaterial)){
      this.clear();this.key='';
    }
    this.sync(mode,generation,plan);
    try{
      for(const b of this.bindings){b.mesh.geometry=b.geometry;b.mesh.material=b.material;}
      return draw();
    }finally{this.detach();}
  }
  private createTexture(result:LightmapResult,mode:LightmapView,channel:number):THREE.DataTexture {
    if(Math.max(result.layout.width,result.layout.height)>this.maxTextureSize)throw new Error('Atlas exceeds WebGL texture limit');
    const values=mode==='direct-debug'?result.direct:result.indirect;
    const data=new Uint16Array(values.length);for(let i=0;i<values.length;i++)data[i]=THREE.DataUtils.toHalfFloat(values[i]!);
    const texture=new THREE.DataTexture(data,result.layout.width,result.layout.height,THREE.RGBAFormat,THREE.HalfFloatType);
    texture.channel=channel;texture.colorSpace=THREE.NoColorSpace;texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;
    return texture;
  }
  sync(mode:LightmapView,generation:number,plan?:()=>StaticDiffuseMask):void {
    const d=this.registry.diagnostics();let mask:StaticDiffuseMask|undefined,planError:string|null=null;
    if(mode==='hybrid'&&d.valid){try{if(!plan)throw new Error('Static diffuse plan unavailable');mask=plan();}catch(e){planError=e instanceof Error?e.message:String(e);}}
    const hybrid=mask!==undefined&&hasStaticDiffuse(mask),stationary=mask!==undefined&&hasStationaryVisibility(mask);
    const key=JSON.stringify([mode,generation,d.published,d.valid,mask,planError]);
    if(key===this.key)return;this.key=key;this.clear();this.error=planError;
    if(mode==='off'||!d.valid)return;
    const result=this.registry.getResult();if(!result)return;
    try{
      const chunk=THREE.ShaderChunk.lights_fragment_maps;
      const expression=chunk.match(/vec3\s+lightMapIrradiance\s*=\s*([^;]+);/)?.[1];
      if(!expression||!/^lightMapTexel\.rgb\s*\*\s*lightMapIntensity(?:\s*\*\s*PI)?$/.test(expression.trim()))throw new Error('Unsupported Three.js lightmap irradiance convention');
      const intensity=/\bPI\b/.test(expression)?1/Math.PI:1;
      const channel=[1,2,3].find(n=>this.meshes.every(m=>!m.geometry.getAttribute(`uv${n}`)&&!materialsOf(m.material).some(material=>Object.values(material).some(v=>v instanceof THREE.Texture&&v.channel===n))));
      if(channel===undefined)throw new Error('No unused UV channel for the lightmap atlas');
      if(hybrid||stationary){
        // Preflight the actual installed ShaderChunk before allocating consumer bindings.
        patchStaticDiffuse(THREE.ShaderLib.standard.fragmentShader,THREE.ShaderChunk.lights_fragment_begin,mask!);
        if(!/RE_IndirectDiffuse_Physical/.test(THREE.ShaderChunk.lights_physical_pars_fragment))throw new Error('Unsupported Three.js diffuse response');
        if(hybrid)this.directTexture=this.createTexture(result,'direct-debug',channel);
        if(stationary){
          if(!result.stationaryVisibility||!result.stationaryShadows)throw new Error('Stationary visibility archive is unavailable');
          this.stationaryLightIds=new Set(result.stationaryShadows.assignments.map(a=>a.id));
          this.stationaryTexture=new THREE.DataTexture(Uint8Array.from(result.stationaryVisibility,v=>v*255),result.layout.width,result.layout.height,THREE.RGBAFormat,THREE.UnsignedByteType);
          this.stationaryTexture.colorSpace=THREE.NoColorSpace;this.stationaryTexture.flipY=false;this.stationaryTexture.generateMipmaps=false;this.stationaryTexture.minFilter=this.stationaryTexture.magFilter=THREE.LinearFilter;this.stationaryTexture.needsUpdate=true;
        }
      }
      this.texture=this.createTexture(result,mode,channel);
      const chartsByMesh=new Map<string,typeof result.layout.charts[number][]>();
      for(const chart of result.layout.charts){const list=chartsByMesh.get(chart.primitiveId)??[];list.push(chart);chartsByMesh.set(chart.primitiveId,list);}
      for(const mesh of this.meshes){
        const charts=chartsByMesh.get(this.identity(mesh));if(!charts?.length)continue;
        if(materialsOf(mesh.material).some(m=>!['MeshStandardMaterial','MeshPhysicalMaterial'].includes(m.type)||m.lightMap))throw new Error('Lightmap requires PBR slots without external lightmaps');
        const originalGeometry=mesh.geometry,originalMaterial=mesh.material,geometry=originalGeometry.index?originalGeometry.toNonIndexed():originalGeometry.clone();
        const count=geometry.getAttribute('position').count,uv=new Float32Array(count*2);
        if((hybrid||stationary)&&charts.length*3!==count){geometry.dispose();throw new Error('Incomplete triangle coverage for Static diffuse composition');}
        for(const chart of charts){if(chart.triangle*3+2>=count){geometry.dispose();throw new Error('Atlas geometry mismatch');}for(let k=0;k<3;k++)uv.set(chart.uv[k]!,chart.triangle*6+k*2);}
        geometry.setAttribute(`uv${channel}`,new THREE.BufferAttribute(uv,2));
        const material=mapSlots(originalMaterial,originalMaterial=>{const material=originalMaterial.clone();
        sourceMaterials.set(material,lightmapSourceMaterial(originalMaterial));
        material.defines={...originalMaterial.defines};
        material.lightMap=this.texture;material.lightMapIntensity=intensity;
        const compile=originalMaterial.onBeforeCompile;
        const baseKey=originalMaterial.customProgramCacheKey();
        material.onBeforeCompile=(shader,renderer)=>compile.call(material,shader,renderer);
        material.onBeforeRender=originalMaterial.onBeforeRender;
        material.customProgramCacheKey=()=>baseKey;
        if(hybrid||stationary){
          const directTexture=this.directTexture,stationaryTexture=this.stationaryTexture,staticMask=mask!;
          material.onBeforeCompile=(shader,renderer)=>{
            compile.call(material,shader,renderer);
            let declarations='';
            if(hybrid){shader.uniforms.radianceStaticAtlas={value:directTexture};declarations+='uniform sampler2D radianceStaticAtlas;\n';}
            if(stationary){shader.uniforms.radianceStationaryAtlas={value:stationaryTexture};declarations+='uniform sampler2D radianceStationaryAtlas;\n';}
            shader.fragmentShader=declarations+patchStaticDiffuse(shader.fragmentShader,THREE.ShaderChunk.lights_fragment_begin,staticMask);
          };
          material.customProgramCacheKey=()=>`${baseKey}|radiance-precomputed-direct:${JSON.stringify(staticMask)}`;
        }else if(mode.endsWith('-debug')){
          // Isolated irradiance visualization, not a second provider of PBR lighting.
          material.onBeforeCompile=(shader,renderer)=>{
            compile.call(material,shader,renderer);
            shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight = texture2D( lightMap, vLightMapUv ).rgb;\n#include <opaque_fragment>');
          };
          material.customProgramCacheKey=()=>`${baseKey}|radiance-lightmap-debug-${mode}`;
        }
        material.needsUpdate=true;return material;});mesh.geometry=geometry;mesh.material=material;
        this.bindings.push({mesh,originalGeometry,originalMaterial,geometry,material});
      }
      if(this.bindings.length!==chartsByMesh.size)throw new Error('Missing consumer lightmap primitive');
      this.composition=mode.endsWith('-debug')?'debug':`${hybrid?'static-direct-baked; indirect-baked':'indirect-only; native direct retained'}${stationary?'; stationary-static-visibility; native shadow scope per receiver coverage':''}`;
    }catch(e){this.clear();this.error=e instanceof Error?e.message:String(e);}
  }
  stationaryShadowCoverage():StationaryShadowCoverage|null {
    if(!this.stationaryTexture||!this.texture||!this.registry.diagnostics().valid)return null;
    const receivers=new Set<THREE.Object3D>();
    for(const b of this.bindings){
      if(b.mesh.geometry!==b.geometry)continue;
      if(materialsOf(b.mesh.material).every(m=>m.lightMap===this.texture&&m.customProgramCacheKey().includes('|radiance-precomputed-direct:')))receivers.add(b.mesh);
    }
    return receivers.size?{lightIds:this.stationaryLightIds,receivers}:null;
  }
  sourceUV():Record<string,TriangleUV[]> {
    const result:Record<string,TriangleUV[]>={};
    for(const mesh of this.meshes){const g=this.bindings.find(b=>b.mesh===mesh)?.originalGeometry??mesh.geometry,a=g.getAttribute('uv1');if(!a)continue;
      const count=g.index?.count??g.getAttribute('position').count;if(count%3||a.count!==g.getAttribute('position').count)continue;
      const triangles:TriangleUV[]=[];for(let i=0;i<count;i+=3){const ids=[0,1,2].map(k=>g.index?g.index.getX(i+k):i+k);triangles.push(ids.map(id=>[a.getX(id),a.getY(id)]) as unknown as TriangleUV);}result[this.identity(mesh)]=triangles;
    }return result;
  }
  diagnostics(){return {boundMeshes:this.bindings.length,textureResident:!!this.texture,allocatedBytes:[this.texture,this.directTexture].reduce((n,t)=>n+(t?t.image.width*t.image.height*8:0),0)+(this.stationaryTexture?this.stationaryTexture.image.width*this.stationaryTexture.image.height*4:0),staticDirectTextureResident:!!this.directTexture,stationaryShadowTextureResident:!!this.stationaryTexture,stationaryShadowBytes:this.stationaryTexture?this.stationaryTexture.image.width*this.stationaryTexture.image.height*4:0,composition:this.composition,lastError:this.error};}
  contextLost():void{this.dispose();}
  dispose():void{this.clear();this.key='';}
}
