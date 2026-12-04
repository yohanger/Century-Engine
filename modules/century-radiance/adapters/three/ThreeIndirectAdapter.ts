import * as THREE from 'three';
import type { IndirectLightingCache } from '../../src/index.js';
import { patchIndirectSH } from './IndirectSHComposition.js';
import { materialsOf, mapSlots, disposeSlots, type PBRMesh as Mesh, type PBRSlots } from './MaterialSlots.js';
type Binding={original:PBRSlots;material:PBRSlots;uniform:{value:THREE.Vector3[]};covered:boolean};
export class ThreeIndirectAdapter {
  private bindings=new Map<Mesh,Binding>();private readonly byId=new Map<string,Mesh>();private incrementalUpdates=0;private incrementalQueries=0;private generation=-1;private receiverRevision=-1;private publication=-1;private valid=false;private error:string|null=null;
  constructor(private readonly cache:IndirectLightingCache,private readonly meshes:readonly Mesh[],private readonly identify?:(mesh:Mesh)=>string){for(const mesh of meshes)this.byId.set(this.identity(mesh),mesh);}
  private identity(mesh:Mesh):string{return this.identify?.(mesh)??String(mesh.userData.radiancePrimitiveId??mesh.uuid);}
  render<T>(generation:number,draw:()=>T):T {
    for(const [mesh,b] of this.bindings)if(mesh.material===b.original)mesh.material=b.material;
    try{
      const valid=this.cache.isValid,publication=this.cache.publicationCount;
      const compatible=generation===this.generation&&this.receiverRevision>=0&&publication===this.publication&&valid===this.valid&&!this.error&&[...this.bindings].every(([mesh,b])=>mesh.material===b.material);
      const changes=compatible?this.cache.receiverChangesSince(this.receiverRevision):null;
      if(!changes?.transformsOnly||changes.ids===null||!this.updateTransforms(changes.ids,true,generation))this.sync(true,generation);
      this.receiverRevision=this.cache.receiverRevision;this.publication=publication;this.valid=valid;
      return draw();
    }
    finally{for(const [mesh,b] of this.bindings)if(mesh.material===b.material)mesh.material=b.original;}
  }
  sync(enabled:boolean,generation:number):void{
    this.receiverRevision=-1;
    if(generation!==this.generation){this.dispose();this.generation=generation;this.error=null;}
    for(const mesh of this.meshes){
      const id=this.identity(mesh),c=enabled?this.cache.sample(id):null;
      if(!enabled||!this.cache.isReceiver(id)||this.error){this.restore(mesh);continue;}
      let binding=this.bindings.get(mesh);
      if(binding&&mesh.material!==binding.material){this.restore(mesh);binding=undefined;}
      if(!binding){
        const original=mesh.material,uniform={value:Array.from({length:4},()=>new THREE.Vector3())};
        try{if(materialsOf(original).some(m=>!['MeshStandardMaterial','MeshPhysicalMaterial'].includes(m.type)||m.lightMap))throw new Error('Unsupported consumer material for ILC');if(!/vec3\s+irradiance\s*=/.test(THREE.ShaderChunk.lights_fragment_begin)||!/RE_IndirectDiffuse\s*\(\s*irradiance,/.test(THREE.ShaderChunk.lights_fragment_end))throw new Error('Unsupported native irradiance contract');patchIndirectSH(THREE.ShaderLib.standard.fragmentShader);}catch(e){this.error=e instanceof Error?e.message:String(e);continue;}
        const material=mapSlots(original,original=>{const material=original.clone();material.defines={...original.defines};
        const key=original.customProgramCacheKey();
        material.customProgramCacheKey=()=>key+'|century-volume-sh-l1';
        material.onBeforeRender=original.onBeforeRender;
        material.onBeforeCompile=(shader,renderer)=>{original.onBeforeCompile.call(material,shader,renderer);shader.uniforms.centuryVolumeSH=uniform;try{shader.fragmentShader=patchIndirectSH(shader.fragmentShader);}catch(e){this.error=e instanceof Error?e.message:String(e);}};
        return material;});
        binding={original,material,uniform,covered:false};this.bindings.set(mesh,binding);mesh.material=material;
      }
      this.updateCoefficients(binding,c);
    }
  }
  updateTransforms(ids:readonly string[],enabled:boolean,generation:number,hostMaterial:(mesh:Mesh)=>PBRSlots=mesh=>mesh.material):boolean{
    if(generation!==this.generation||this.error)return false;
    if(!enabled)return true;
    const updates:{binding:Binding;coefficients:readonly number[]|null}[]=[];
    for(const id of ids){const mesh=this.byId.get(id);if(!mesh)continue;const binding=this.bindings.get(mesh),c=this.cache.sample(id);this.incrementalQueries++;if(this.cache.isReceiver(id)!==!!binding||binding&&hostMaterial(mesh)!==binding.material)return false;if(binding)updates.push({binding,coefficients:c});}
    for(const {binding,coefficients:c} of updates){this.updateCoefficients(binding,c);this.incrementalUpdates++;}return true;
  }
  private updateCoefficients(binding:Binding,c:readonly number[]|null):void{binding.covered=c!==null;for(let i=0;i<4;i++)binding.uniform.value[i]!.set(c?.[i*3]??0,c?.[i*3+1]??0,c?.[i*3+2]??0);}
  private restore(mesh:Mesh):void{const b=this.bindings.get(mesh);if(!b)return;if(mesh.material===b.material)mesh.material=b.original;disposeSlots(b.material);this.bindings.delete(mesh);}
  isBound(mesh:Mesh):boolean{return this.bindings.get(mesh)?.covered??false;}
  diagnostics(){return {incrementalUpdates:this.incrementalUpdates,incrementalQueries:this.incrementalQueries,residentBindings:this.bindings.size,boundMeshes:[...this.bindings.values()].filter(b=>b.covered).length,composition:this.bindings.size?'indirect-sh-l1; native direct retained':'off',lastError:this.error};}
  dispose():void{this.receiverRevision=-1;for(const mesh of this.bindings.keys())this.restore(mesh);}
}
