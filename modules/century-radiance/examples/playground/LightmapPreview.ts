import type * as THREE from 'three';
import type { StaticDiffuseMask } from '../../adapters/three/StaticDiffuseComposition.js';
import { bakeSettings, type BakeQuality, type CenturyRadiance } from '../../src/index.js';
import { ThreeLightmapAdapter, type LightmapView } from '../../adapters/three/ThreeLightmapAdapter.js';

export class LightmapPreview {
  private readonly adapter:ThreeLightmapAdapter;
  private readonly mode:HTMLSelectElement;
  private readonly buildButton:HTMLButtonElement;
  private readonly status:HTMLElement;
  private readonly cancelButton:HTMLButtonElement;
  private readonly importButton:HTMLInputElement;
  private readonly exportButton:HTMLButtonElement;
  private readonly progress:HTMLProgressElement;
  constructor(private readonly radiance:CenturyRadiance,meshes:readonly THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>[],renderer:THREE.WebGLRenderer,private readonly root:HTMLElement,private readonly canBuild:()=>boolean,private readonly notify:(message:string,error?:boolean)=>void,private readonly benchmark:(control:{get:()=>string;set:(mode:string)=>void;describe:()=>unknown})=>void,private readonly benchmarking:()=>boolean){
    this.adapter=new ThreeLightmapAdapter(radiance.lightmaps,meshes,renderer.capabilities.maxTextureSize);
    this.mode=this.element('#lightmap-mode');this.buildButton=this.element('#lightmap-build');this.status=this.element('#lightmap-status');this.cancelButton=this.element('#lightmap-cancel');this.importButton=this.element('#lightmap-import');this.exportButton=this.element('#lightmap-export');this.progress=this.element('#lightmap-progress');
    this.buildButton.addEventListener('click',()=>void this.build());this.cancelButton.addEventListener('click',()=>radiance.lightmaps.cancel());
    this.element<HTMLButtonElement>('#lightmap-benchmark').addEventListener('click',()=>this.benchmark({get:()=>this.mode.value,set:mode=>{this.mode.value=mode;},describe:()=>this.adapter.diagnostics()}));
    this.exportButton.addEventListener('click',()=>this.export());this.importButton.addEventListener('change',()=>void this.import());
  }
  private element<T extends Element>(selector:string):T{const el=this.root.querySelector<T>(selector);if(!el)throw new Error(`Missing ${selector}`);return el;}
  private async build():Promise<void>{
    if(!this.canBuild())return;
    try{const quality=this.element<HTMLSelectElement>('#lightmap-quality').value as BakeQuality,n=this.element<HTMLInputElement>('#lightmap-density').valueAsNumber;
      this.notify('Lightmaps: construcción explícita iniciada');
      await this.radiance.lightmaps.build(bakeSettings(quality),{texelsPerEdge:n,maxAtlasSize:512,maxTexels:262144},{onProgress:f=>{this.progress.value=f;}},this.adapter.sourceUV());
      this.mode.value='hybrid';this.notify('Lightmaps: atlas HDR publicado');
    }catch(e){this.notify(e instanceof Error?e.message:String(e),true);}
  }
  private export():void{const result=this.radiance.lightmaps.getResult();if(!result)return;const url=URL.createObjectURL(new Blob([JSON.stringify(result)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='century-lightmaps.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.notify('Exportación de atlas solicitada');}
  private async import():Promise<void>{const file=this.importButton.files?.[0];if(!file||!this.canBuild())return;try{if(file.size>64*1024*1024)throw new Error('Atlas demasiado grande');await this.radiance.lightmaps.importResult(await file.text());this.mode.value='hybrid';this.notify('Atlas importado y validado');}catch(e){this.notify(e instanceof Error?e.message:String(e),true);}finally{this.importButton.value='';}}
  get modeValue():string{return this.mode.value;}
  sync(generation:number,plan:()=>StaticDiffuseMask):void{this.adapter.sync(this.mode.value as LightmapView,generation,plan);}
  stationaryShadowCoverage(){return this.adapter.stationaryShadowCoverage();}
  get adapterError():string|null{return this.adapter.diagnostics().lastError;}
  updateControls():void{const d=this.radiance.lightmaps.diagnostics(),active=d.state==='building';this.buildButton.disabled=active||!this.canBuild();this.cancelButton.disabled=!active;this.importButton.disabled=active||!this.canBuild();this.exportButton.disabled=d.published===0||d.width===0;this.mode.disabled=active||this.benchmarking();this.element<HTMLButtonElement>('#lightmap-benchmark').disabled=active||!d.valid||!this.canBuild()||this.benchmarking();this.progress.value=d.progress;const a=this.adapter.diagnostics();this.status.textContent=`${d.state} · ${d.valid?'vigente':'sin atlas vigente'}\n${d.width}×${d.height} · ${d.coveredTexels} texels · ${d.charts} charts\n${d.totalMs.toFixed(1)} ms · ${a.boundMeshes} mallas · ${a.allocatedBytes} bytes atlas estimados\n${a.composition}${a.lastError?'\n'+a.lastError:''}`;}
  snapshot(){return {mode:this.mode.value,registry:this.radiance.lightmaps.diagnostics(),adapter:this.adapter.diagnostics()};}
  contextLost():void{this.adapter.contextLost();}
  dispose():void{this.adapter.dispose();}
}
