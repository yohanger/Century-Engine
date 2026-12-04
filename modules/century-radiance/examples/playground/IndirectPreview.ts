import * as THREE from 'three';
import { bakeSettings, defaultVolumeSettings, evaluateIrradiance, probePoint, volumeStencil, type Vec3, type BakeQuality, type Bounds, type CenturyRadiance } from '../../src/index.js';
import { ThreeIndirectAdapter } from '../../adapters/three/ThreeIndirectAdapter.js';
import type { PBRMesh as Mesh, PBRSlots } from '../../adapters/three/MaterialSlots.js';
export class IndirectPreview{
  private readonly adapter:ThreeIndirectAdapter;private points:THREE.Points|null=null;private region:THREE.Box3Helper|null=null;private visualKey='';private weightText='';
  private readonly mode:HTMLSelectElement;private readonly progress:HTMLProgressElement;
  constructor(private readonly radiance:CenturyRadiance,private readonly scene:THREE.Scene,meshes:readonly Mesh[],private readonly root:HTMLElement,private readonly mobile:Mesh,private readonly canBuild:()=>boolean,private readonly notify:(message:string,error?:boolean)=>void,benchmark:(control:{get:()=>string;set:(mode:string)=>void;describe:()=>unknown})=>void,private readonly benchmarking:()=>boolean,move:(x:number)=>void){
    this.adapter=new ThreeIndirectAdapter(radiance.indirect,meshes);this.mode=this.el('#indirect-mode');this.progress=this.el('#indirect-progress');
    this.el<HTMLButtonElement>('#indirect-build').addEventListener('click',()=>void this.build());this.el<HTMLButtonElement>('#indirect-cancel').addEventListener('click',()=>radiance.indirect.cancel());
    this.el<HTMLButtonElement>('#indirect-benchmark').addEventListener('click',()=>benchmark({get:()=>this.mode.value,set:v=>{this.mode.value=v;},describe:()=>this.adapter.diagnostics()}));
    this.el<HTMLInputElement>('#indirect-object-x').addEventListener('input',e=>move((e.currentTarget as HTMLInputElement).valueAsNumber));
    this.el<HTMLButtonElement>('#indirect-export').addEventListener('click',()=>{const r=radiance.indirect.getResult();if(!r)return;const url=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='century-indirect-volume.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    this.el<HTMLInputElement>('#indirect-import').addEventListener('change',()=>void this.import());
  }
  private el<T extends Element>(id:string):T{const e=this.root.querySelector<T>(id);if(!e)throw new Error('Missing '+id);return e;}
  private async build():Promise<void>{if(!this.canBuild())return;try{
    const quality=this.el<HTMLSelectElement>('#indirect-quality').value as BakeQuality,spacing=this.el<HTMLInputElement>('#indirect-spacing').valueAsNumber;
    const importance=document.querySelector<HTMLInputElement>('#bake-importance')?.checked?Array.from({length:6},(_,i)=>document.querySelector<HTMLInputElement>(`#bake-bound-${i}`)!.valueAsNumber) as unknown as Bounds:null;
    this.notify('Indirect Lighting Cache: construcción explícita iniciada');await this.radiance.indirect.build(bakeSettings(quality,{importance}),{...defaultVolumeSettings,bounds:importance??defaultVolumeSettings.bounds,spacing},{onProgress:f=>{this.progress.value=f;}});this.mode.value='on';this.notify('Indirect Lighting Cache: volumen SH publicado');
  }catch(e){this.notify(e instanceof Error?e.message:String(e),true);}}
  private async import():Promise<void>{const input=this.el<HTMLInputElement>('#indirect-import'),file=input.files?.[0];if(!file||!this.canBuild())return;try{if(file.size>16*1024*1024)throw new Error('Volumen demasiado grande');await this.radiance.indirect.importResult(await file.text());this.mode.value='on';this.notify('Indirect Lighting Cache: volumen importado');}catch(e){this.notify(e instanceof Error?e.message:String(e),true);}finally{input.value='';}}
  isBound(mesh:Mesh):boolean{return this.adapter.isBound(mesh);}
  get modeValue():string{return this.mode.value;}
  get boundMeshes():number{return this.adapter.diagnostics().boundMeshes;}
  get adapterError():string|null{return this.adapter.diagnostics().lastError;}
  updateTransforms(ids:readonly string[],generation:number,hostMaterial:(mesh:Mesh)=>PBRSlots):boolean{return this.adapter.updateTransforms(ids,this.mode.value==='on',generation,hostMaterial);}
  sync(generation:number):void{this.adapter.sync(this.mode.value==='on',generation);}
  private clearPoints():void{if(this.points){this.scene.remove(this.points);this.points.geometry.dispose();(this.points.material as THREE.Material).dispose();this.points=null;}if(this.region){this.scene.remove(this.region);this.region.geometry.dispose();(this.region.material as THREE.Material).dispose();this.region=null;}}
  updateControls():void{
    const d=this.radiance.indirect.diagnostics(),active=this.radiance.indirect.isBuilding,locked=this.benchmarking();
    this.el<HTMLButtonElement>('#indirect-build').disabled=active||!this.canBuild();this.el<HTMLButtonElement>('#indirect-cancel').disabled=!active;this.el<HTMLInputElement>('#indirect-import').disabled=active||!this.canBuild();this.el<HTMLButtonElement>('#indirect-export').disabled=!d.probes;this.el<HTMLButtonElement>('#indirect-benchmark').disabled=active||!d.valid||!this.canBuild();this.mode.disabled=active||locked;this.el<HTMLInputElement>('#indirect-object-x').disabled=locked;this.el<HTMLSelectElement>('#indirect-visual').disabled=locked;this.progress.value=d.progress;
    const a=this.adapter.diagnostics();this.el('#indirect-status').textContent=`${d.state} · ${d.valid?'vigente':'sin volumen vigente'}\n${d.usableProbes}/${d.probes} sondas · ${d.safeCells} celdas libres\n${d.packedBytes} bytes empaquetados estimados · ${d.totalMs.toFixed(1)} ms\n${d.cacheEntries} objetos · ${d.hits} hits / ${d.misses} misses · ${d.lookupMs.toFixed(2)} ms consulta\n${a.composition} · ${a.boundMeshes} mallas${a.lastError?'\n'+a.lastError:''}${d.lastError?'\n'+d.lastError:''}${this.weightText}`;
    const view=this.el<HTMLSelectElement>('#indirect-visual').value,objectView=view==='weights'||view==='region',center=this.mobile.getWorldPosition(new THREE.Vector3()).toArray() as Vec3,key=JSON.stringify([d.valid,d.published,view,objectView?center:null]);if(key===this.visualKey)return;this.visualKey=key;this.weightText='';this.clearPoints();if(!d.valid||view==='none')return;const r=this.radiance.indirect.getResult();if(!r)return;
    const positions:number[]=[],colors:number[]=[];
    if(objectView){const stencil=volumeStencil(r,center);if(!stencil)return;const b=stencil.bounds;this.region=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(b[0],b[1],b[2]),new THREE.Vector3(b[3],b[4],b[5])),stencil.safe?0x6fc7a0:0xff5544);this.scene.add(this.region);if(view==='region')return;
      for(const [i,k] of stencil.probes.entries()){positions.push(...probePoint(r.layout,k));const w=stencil.weights[i]!;colors.push(...(stencil.safe?[w,.3+.7*w,.15]:[1,.1,.1]));}
      this.weightText='\nPesos: '+stencil.weights.map(v=>v.toFixed(3)).join(', ');
    }else for(let i=0;i<r.layout.probes;i++){const usable=r.usable[i]===1;if(view==='invalid'?usable:!usable)continue;positions.push(...probePoint(r.layout,i));const c=view==='irradiance'?evaluateIrradiance(r.coefficients.slice(i*12,i*12+12),[0,1,0]).map(x=>x/(1+x)):usable?[.25,.7,1]:[1,.15,.12];colors.push(...c);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));this.points=new THREE.Points(g,new THREE.PointsMaterial({size:.09,vertexColors:true,toneMapped:false}));this.scene.add(this.points);
  }
  snapshot(){return {mode:this.mode.value,registry:this.radiance.indirect.diagnostics(),adapter:this.adapter.diagnostics()};}
  dispose():void{this.adapter.dispose();this.clearPoints();this.visualKey='';this.weightText='';}
}
