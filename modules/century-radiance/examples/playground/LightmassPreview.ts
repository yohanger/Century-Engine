import * as THREE from 'three';
import { bakeSettings, bakePresets, type BakeQuality, type BakeSettings, type Bounds, type LightmassController } from '../../src/index.js';

export class LightmassPreview {
  private readonly root = new THREE.Group();
  private renderedKey = '';
  private volume: THREE.Box3Helper | null = null;
  private readonly form: HTMLFormElement;
  private readonly button: HTMLButtonElement;
  private readonly cancelButton: HTMLButtonElement;
  private readonly exportButton: HTMLButtonElement;
  private readonly status: HTMLElement;
  private readonly progress: HTMLProgressElement;
  private readonly mode: HTMLSelectElement;
  private readonly diagnostics: HTMLElement;
  constructor(private readonly controller: LightmassController, private readonly scene: THREE.Scene, private readonly panel: HTMLElement,
    private readonly canBuild: () => boolean, private readonly notify: (message:string,error?:boolean)=>void) {
    this.form=this.element('#bake-form');this.button=this.element('#bake-build');this.cancelButton=this.element('#bake-cancel');
    this.exportButton=this.element('#bake-export');this.status=this.element('#bake-status');this.progress=this.element('#bake-progress');
    this.mode=this.element('#bake-visual');this.diagnostics=this.element('#bake-diagnostics');
    scene.add(this.root);
    this.form.addEventListener('submit',event=>{event.preventDefault();void this.build();});
    this.cancelButton.addEventListener('click',()=>this.controller.cancel());
    this.exportButton.addEventListener('click',()=>this.export());
    this.mode.addEventListener('change',()=>this.sync());
    this.element<HTMLSelectElement>('#bake-quality').addEventListener('change',()=>{
      const preset=bakePresets[this.element<HTMLSelectElement>('#bake-quality').value as BakeQuality];
      this.element<HTMLInputElement>('#bake-rays').value=String(preset.rays);this.element<HTMLInputElement>('#bake-bounces').value=String(preset.bounces);
    });
    this.form.addEventListener('change',()=>this.updateVolume());
    this.element<HTMLInputElement>('#bake-volume-debug').addEventListener('change',()=>this.updateVolume());
  }
  private element<T extends Element>(selector:string):T {const e=this.panel.querySelector<T>(selector);if(!e)throw new Error(`Missing ${selector}`);return e;}
  private bounds():Bounds|null {
    if(!this.element<HTMLInputElement>('#bake-importance').checked)return null;
    const values=Array.from({length:6},(_,i)=>this.element<HTMLInputElement>(`#bake-bound-${i}`).valueAsNumber);
    return values as unknown as Bounds;
  }
  private settings():BakeSettings {return bakeSettings(this.element<HTMLSelectElement>('#bake-quality').value as BakeQuality,{
    samples:this.element<HTMLInputElement>('#bake-samples').valueAsNumber,rays:this.element<HTMLInputElement>('#bake-rays').valueAsNumber,
    bounces:this.element<HTMLInputElement>('#bake-bounces').valueAsNumber,importance:this.bounds(),
  });}
  private async build():Promise<void> {
    if(!this.canBuild()||this.controller.diagnostics().state==='building')return;
    try {
      const settings=this.settings();this.notify('Lightmass: construcción explícita iniciada.');
      const pending=this.controller.build(settings,{onProgress:f=>{this.progress.value=f;this.status.textContent=`Construyendo · ${Math.round(f*100)} %`;}});
      this.sync();await pending;this.notify('Lightmass: resultado HDR publicado.');
    } catch(error){this.notify(error instanceof Error?error.message:String(error),true);}
    finally {this.sync();}
  }
  private export():void {
    const data=this.controller.getResult();if(!data)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download=`century-lightmass-${Date.now()}.json`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    this.notify('Descarga del resultado Lightmass solicitada.');
  }
  private updateVolume():void {
    if(this.volume){this.root.remove(this.volume);this.volume.geometry.dispose();(this.volume.material as THREE.Material).dispose();this.volume=null;}
    if(!this.element<HTMLInputElement>('#bake-volume-debug').checked)return;
    try {const b=this.settings().importance;if(b){this.volume=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(b[0],b[1],b[2]),new THREE.Vector3(b[3],b[4],b[5])),0x80d49a);this.root.add(this.volume);}}catch{ /* Incomplete form drafts are not published. */ }
  }
  private clearSamples():void {for(const object of [...this.root.children])if(object instanceof THREE.Points){object.geometry.dispose();(object.material as THREE.Material).dispose();this.root.remove(object);}}
  sync():void {
    const d=this.controller.diagnostics(),building=d.state==='building';
    this.button.disabled=building||!this.canBuild();this.cancelButton.disabled=!building;this.exportButton.disabled=!d.result;
    for(const input of this.form.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select'))input.disabled=building;
    this.progress.value=d.progress;this.status.textContent=building?`Construyendo · ${Math.round(d.progress*100)} %`:d.state==='complete'?(d.valid?'Resultado válido':'Resultado desactualizado'):d.state==='idle'?'Sin construir':`${d.state==='cancelled'?'Cancelado':'Fallido'}${d.result?' · último resultado conservado':''}`;
    const stats=d.result?.stats;
    this.diagnostics.textContent=stats?`Muestras: ${d.result!.samples} · Importancia: ${stats.importanceSamples}\nRayos: ${stats.rays} · Hits: ${stats.hits} · Ocluidos: ${stats.occluded}\nPreparación Worker: ${stats.prepareMs.toFixed(1)} ms\nTransporte: ${stats.transportMs.toFixed(1)} ms\nTotal: ${d.totalMs.toFixed(1)} ms · JSON: ${d.result!.encodedBytes} bytes`:'Sin resultados publicados.';
    const key=`${d.published}/${d.valid}/${this.mode.value}`;
    if(this.renderedKey===key)return;this.renderedKey=key;this.clearSamples();
    if(!d.valid||this.mode.value==='none')return;
    const samples=this.controller.getPreviewSamples(),positions:number[]=[],colors:number[]=[];
    for(const s of samples){positions.push(...s.point.map((v,i)=>v+s.normal[i]!*0.015));
      const energy=this.mode.value==='direct'?s.direct:this.mode.value==='indirect'?s.indirect:this.mode.value==='emission'?s.emission:[0.25,0.65,1];
      colors.push(...energy.map(v=>v/(1+v)));
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const material=new THREE.PointsMaterial({size:0.09,vertexColors:true,toneMapped:false});this.root.add(new THREE.Points(geometry,material));
  }
  dispose():void {this.clearSamples();if(this.volume){this.volume.geometry.dispose();(this.volume.material as THREE.Material).dispose();}this.scene.remove(this.root);}
}
