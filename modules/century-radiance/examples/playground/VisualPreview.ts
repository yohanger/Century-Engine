import * as THREE from 'three';
import { ThreeVisualAdapter } from '../../adapters/three/ThreeVisualAdapter.js';
import { VisualVolumeRegistry,visualSettings,type Vec3,type VisualSettings } from '../../src/index.js';

export class VisualPreview {
  private adapter:ThreeVisualAdapter;
  private volumes=new VisualVolumeRegistry();
  private base=visualSettings();
  private current=visualSettings();
  private readonly neutral=visualSettings();
  private enabled:HTMLInputElement;
  private lastError:string|null=null;
  private lastInputError:string|null=null;
  private position=new THREE.Vector3();
  constructor(renderer:THREE.WebGLRenderer,private panel:HTMLElement,private report:(message:string,error?:boolean)=>void,private baked:(mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>)=>boolean=()=>false){
    this.adapter=new ThreeVisualAdapter(renderer);this.enabled=this.input('visual-enabled');
    this.button('visual-apply').addEventListener('click',()=>this.edit(()=>{const settings=this.read();const samples=Number(this.panel.querySelector<HTMLSelectElement>('#visual-msaa')!.value);if(samples!==0&&samples!==2&&samples!==4)throw new Error('MSAA inválido');this.adapter.setAntialiasSamples(samples);this.base=settings;}));
    this.button('visual-volume-set').addEventListener('click',()=>this.edit(()=>{
      const global=this.input('visual-global').checked,bounds=global?null:{min:this.vector('visual-min'),max:this.vector('visual-max')};
      this.volumes.set({id:this.input('visual-id').value,priority:this.number('visual-priority'),weight:this.number('visual-weight'),blendRadius:this.number('visual-radius'),bounds,overrides:this.read()});
    }));
    this.button('visual-volume-remove').addEventListener('click',()=>this.edit(()=>this.volumes.remove(this.input('visual-id').value)));
    this.enabled.addEventListener('change',()=>{this.lastError=null;});
  }
  private input(id:string):HTMLInputElement{return this.panel.querySelector<HTMLInputElement>('#'+id)!;}
  private button(id:string):HTMLButtonElement{return this.panel.querySelector<HTMLButtonElement>('#'+id)!;}
  private number(id:string):number{return this.input(id).valueAsNumber;}
  private vector(id:string):Vec3{const a=this.input(id).value.split(',').map(x=>x.trim()===''?NaN:Number(x));if(a.length!==3||!a.every(Number.isFinite))throw new Error('Se requieren tres coordenadas finitas');return [a[0]!,a[1]!,a[2]!];}
  private read():VisualSettings{return visualSettings({exposure:this.number('visual-exposure'),autoExposure:this.number('visual-auto-exposure'),adaptationSpeed:this.number('visual-adaptation-speed'),bloomStrength:this.number('visual-bloom'),bloomThreshold:this.number('visual-threshold'),saturation:this.number('visual-saturation'),contrast:this.number('visual-contrast'),aoStrength:this.number('visual-ao-strength'),aoRadius:this.number('visual-ao-radius')});}
  private edit(work:()=>void):void{try{work();this.lastInputError=null;this.report('Composición visual actualizada');}catch(e){this.lastInputError=String(e);this.report(this.lastInputError,true);}}
  render(scene:THREE.Scene,camera:THREE.Camera,bypass:boolean):void{
    this.current=!this.enabled.checked||bypass?this.neutral:this.volumes.count?this.volumes.resolve(this.base,camera.getWorldPosition(this.position).toArray() as Vec3):this.base;
    try{this.adapter.render(scene,camera,this.current,undefined,this.baked);}catch(e){this.lastError=String(e);this.enabled.checked=false;this.adapter.reset();this.report('Composición visual desactivada: '+this.lastError,true);this.current=visualSettings();this.adapter.render(scene,camera,this.current,undefined,this.baked);}
  }
  reset():void{this.adapter.reset();this.base=visualSettings();this.current=visualSettings();this.volumes.reset();this.enabled.checked=false;this.lastError=this.lastInputError=null;this.adapter.setAntialiasSamples(4);this.panel.querySelector<HTMLSelectElement>('#visual-msaa')!.value='4';for(const [id,value] of [['visual-exposure',1.05],['visual-auto-exposure',0],['visual-adaptation-speed',2],['visual-bloom',0],['visual-threshold',1],['visual-saturation',1],['visual-contrast',1],['visual-ao-strength',0],['visual-ao-radius',.75]] as const)this.input(id).value=String(value);}
  contextLost():void{this.adapter.contextLost();}
  dispose():void{this.adapter.dispose();}
  diagnostics(){return {enabled:this.enabled.checked,settings:{...this.current},volumes:this.volumes.count,lastError:this.lastError,lastInputError:this.lastInputError,...this.adapter.diagnostics()};}
}
