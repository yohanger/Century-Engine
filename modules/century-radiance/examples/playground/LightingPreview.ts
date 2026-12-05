import shadowDefaults from '../../adapters/three/shadow-defaults.json';
import { BenchmarkHistory, benchmarkDifference, type BenchmarkSignature } from './Diagnostics.js';
import * as THREE from 'three';
import { ThreeLightingAdapter } from '../../adapters/three/ThreeLightingAdapter.js';
import { shadowProfiles, type CenturyRadiance, type LightDescriptor, type ShadowProfileName, type Mobility, type Vec3 } from '../../src/index.js';

const linear=(hex:number):Vec3=>{const c=new THREE.Color(hex);return [c.r,c.g,c.b];};
const base={mobility:'Stationary' as Mobility,enabled:true,castShadow:true,...shadowDefaults,range:9,innerAngle:Math.PI/9,outerAngle:Math.PI/5,direction:[0,-1,0] as Vec3,priority:0};
function defaults():LightDescriptor[]{return [
  {...base,id:'sun',kind:'Directional',color:linear(0xffe4bd),intensity:3.2,position:[5,9,4],direction:[-5,-9,-4],priority:3},
  {...base,id:'point',kind:'Point',color:linear(0x80cfff),intensity:28,position:[2,3.2,1.5],priority:2},
  {...base,id:'spot',kind:'Spot',mobility:'Movable',color:linear(0xffcf9a),intensity:40,position:[-3,3,2],direction:[1,-1,-1],enabled:false,priority:1},
];}
export class LightingPreview {
  private readonly adapter:ThreeLightingAdapter;
  private readonly select:HTMLSelectElement;
  private readonly form:HTMLFormElement;
  private readonly profile:HTMLSelectElement;
  private readonly direct:HTMLInputElement;
  private readonly shadows:HTMLInputElement;
  private readonly debug:HTMLInputElement;
  private helper:THREE.Object3D|null=null;
  private helperKey='';
  private profileName:ShadowProfileName='Compatibility';
  private currentGeneration=-1;
  private benchmark:{kind:'shadows'|'lightmaps'|'indirect'|'environment';mapControl?:{get:()=>string;set:(mode:string)=>void;describe:()=>unknown};priorMap?:string;phase:'warmup'|'measure';index:number;last:number;records:{mode:string;rafMs:number[];cpuMs:number[];shadowSubmissions:number;composition?:unknown}[];before:number;prior:boolean;priorDebug:boolean;remaining:number;sceneRevision:number;signature:BenchmarkSignature|null}|null=null;
  private readonly history=new BenchmarkHistory();
  private readonly modes=['off','on','on-rebuild'];
  constructor(private readonly radiance:CenturyRadiance,private readonly scene:THREE.Scene,private readonly renderer:THREE.WebGLRenderer,private readonly root:HTMLElement,private readonly notify:(message:string,error?:boolean)=>void){
    this.adapter=new ThreeLightingAdapter(radiance.lights,radiance.shadows,scene,renderer);
    this.select=this.element<HTMLSelectElement>('#light-select');this.form=this.element<HTMLFormElement>('#light-form');this.profile=this.element<HTMLSelectElement>('#shadow-profile');this.direct=this.element<HTMLInputElement>('#direct-enabled');this.shadows=this.element<HTMLInputElement>('#shadows-enabled');this.debug=this.element<HTMLInputElement>('#light-debug');
    this.select.addEventListener('change',()=>{this.read();this.helperKey='';});
    this.form.addEventListener('submit',e=>{e.preventDefault();try{this.commit();this.notify('Propiedades de luz actualizadas');}catch(error){this.notify(String(error),true);this.read();}});
    this.profile.addEventListener('change',()=>{this.profileName=this.profile.value as ShadowProfileName;this.applyBudget();});
    this.direct.addEventListener('change',()=>{this.radiance.lights.setEnabled(this.direct.checked);});
    this.shadows.addEventListener('change',()=>this.radiance.shadows.setEnabled(this.shadows.checked&&this.direct.checked));
    this.debug.addEventListener('change',()=>{this.helperKey='';});
    this.element<HTMLButtonElement>('#lighting-benchmark').addEventListener('click',()=>this.startBenchmark());
    this.initialize();
  }
  private element<T extends Element>(selector:string):T {const e=this.root.querySelector<T>(selector);if(!e)throw new Error(`Missing ${selector}`);return e;}
  private field(name:string):HTMLInputElement {return this.element<HTMLInputElement>(`[name="${name}"]`);}
  private applyBudget():void {
    this.radiance.shadows.setBudget(shadowProfiles[this.profileName]);
  }
  initialize():void {
    if(this.benchmark)this.abortBenchmark('Reinicio');
    this.radiance.lights.setEnabled(true);this.radiance.shadows.setEnabled(true);this.direct.checked=true;this.shadows.checked=true;this.applyBudget();
    for(const d of defaults())this.radiance.lights.set(d);
    this.select.replaceChildren(...this.radiance.lights.list().map(d=>{const option=document.createElement('option');option.value=d.id;option.textContent=`${d.kind} Light`;return option;}));this.select.value='sun';this.read();this.helperKey='';
  }
  selectLight(id:string):void {if(this.radiance.lights.get(id)){this.select.value=id;this.read();this.helperKey='';}}
  private read():void {
    const d=this.radiance.lights.get(this.select.value);if(!d)return;
    this.field('enabled').checked=d.enabled;this.field('castShadow').checked=d.castShadow;
    this.field('mobility').value=d.mobility;this.field('color').value='#'+new THREE.Color(...d.color).getHexString();
    for(const name of ['intensity','range','shadowExtent','shadowBias','shadowNormalBias','priority'] as const)this.field(name).value=String(d[name]);
    this.field('innerAngle').value=String(d.innerAngle*180/Math.PI);this.field('outerAngle').value=String(d.outerAngle*180/Math.PI);
    for(let i=0;i<3;i++){this.field(`p${i}`).value=String(d.position[i]);this.field(`d${i}`).value=String(d.direction[i]);}
    this.element<HTMLElement>('#light-kind').textContent=d.kind;
    for(const name of ['range','innerAngle','outerAngle','shadowExtent'] as const)this.field(name).disabled=(name==='range'&&d.kind==='Directional')||((name==='innerAngle'||name==='outerAngle')&&d.kind!=='Spot')||(name==='shadowExtent'&&d.kind!=='Directional');
  }
  private commit():void {
    const old=this.radiance.lights.get(this.select.value);if(!old)return;
    const number=(n:string)=>{const v=this.field(n).value.trim();if(!v)throw new Error(`Valor vacío: ${n}`);return Number(v);};
    const color=new THREE.Color(this.field('color').value);
    this.radiance.lights.set({...old,enabled:this.field('enabled').checked,castShadow:this.field('castShadow').checked,mobility:this.field('mobility').value as Mobility,color:[color.r,color.g,color.b],intensity:number('intensity'),range:number('range'),shadowExtent:number('shadowExtent'),shadowBias:number('shadowBias'),shadowNormalBias:number('shadowNormalBias'),priority:number('priority'),innerAngle:number('innerAngle')*Math.PI/180,outerAngle:number('outerAngle')*Math.PI/180,position:[number('p0'),number('p1'),number('p2')],direction:[number('d0'),number('d1'),number('d2')]});this.read();this.helperKey='';
  }
  private clearHelper():void {
    if(!this.helper)return;this.scene.remove(this.helper);
    if(this.helper instanceof THREE.CameraHelper)this.helper.dispose();
    else if(this.helper instanceof THREE.LineSegments){this.helper.geometry.dispose();(this.helper.material as THREE.Material).dispose();}
    this.helper=null;
  }
  private refreshHelper():void {
    const d=this.radiance.lights.get(this.select.value),light=d&&this.adapter.object(d.id);
    const key=JSON.stringify([this.debug.checked,d,this.currentGeneration]);if(key===this.helperKey)return;
    this.helperKey=key;this.clearHelper();if(!this.debug.checked||!d||!light)return;
    if(light instanceof THREE.DirectionalLight){this.helper=new THREE.CameraHelper(light.shadow.camera);}
    else {
      const g=d.kind==='Point'?new THREE.SphereGeometry(d.range,16,10):new THREE.ConeGeometry(Math.tan(d.outerAngle)*d.range,d.range,20,1,true);
      const edges=new THREE.WireframeGeometry(g);g.dispose();const helper=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:0xe1b46c,depthTest:false}));
      helper.position.set(...d.position);if(d.kind==='Spot'){helper.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...d.direction).negate());helper.position.addScaledVector(new THREE.Vector3(...d.direction),d.range/2);}this.helper=helper;
    }
    this.scene.add(this.helper);
  }
  beforeRender(generation:number, signature:BenchmarkSignature|null):void {
    const b=this.benchmark;if(b&&signature){const difference=b.signature?benchmarkDifference(b.signature,signature):null;if(b.sceneRevision!==this.radiance.scene.getSpatialRevision())this.abortBenchmark('Benchmark interrumpido: revisión espacial');else if(difference)this.abortBenchmark('Benchmark interrumpido: '+difference);else if(b.kind==='lightmaps'&&!this.radiance.lightmaps.diagnostics().valid)this.abortBenchmark('Benchmark interrumpido: atlas desactualizado');else if(b.kind==='indirect'&&!this.radiance.indirect.isValid)this.abortBenchmark('Benchmark interrumpido: volumen SH desactualizado');else if(!b.signature)b.signature=structuredClone(signature);}
    this.currentGeneration=generation;this.radiance.shadows.setEnabled(this.shadows.checked&&this.direct.checked);
    if(this.benchmark?.kind==='shadows'&&this.benchmark.index===2)this.radiance.shadows.invalidate();
    this.adapter.sync(generation);
    this.refreshHelper();
  }
  afterRender(now:number,cpuMs:number):void {this.adapter.afterRender();if(this.helper instanceof THREE.CameraHelper)this.helper.update();this.sampleBenchmark(now,cpuMs);}
  private lock(value:boolean):void {for(const e of this.root.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLButtonElement>('input,select,button')){if(e.closest('#light-form')&&e.disabled&&!value)continue;e.disabled=value;}if(!value){for(const e of this.form.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement>('input,button,select'))e.disabled=false;this.read();}}
  renderStationaryShadows<T>(coverage:()=>import('../../adapters/three/ThreeLightmapAdapter.js').StationaryShadowCoverage|null,draw:()=>T):T {return this.adapter.renderStationaryShadows(this.radiance.scene,coverage,mesh=>typeof mesh.userData.radiancePrimitiveId==='string'?mesh.userData.radiancePrimitiveId:undefined,draw);}
  staticDiffusePlan(camera:THREE.Camera){return this.adapter.staticDiffusePlan(camera);}
  get shadowPreview():boolean{return this.shadows.checked;}
  set shadowPreview(value:boolean){this.shadows.checked=value;}
  lockGameplay(value:boolean):void{this.lock(value);}
  get benchmarking():boolean{return this.benchmark!==null;}
  get measuringLightmaps():boolean{return this.benchmark?.kind==='lightmaps';}
  get measuringEnvironment():boolean{return this.benchmark?.kind==='environment';}
  get measuringIndirect():boolean{return this.benchmark?.kind==='indirect';}
  private startBenchmark():void {
    if(this.benchmark||!this.direct.checked||this.radiance.lights.diagnostics().active===0){this.notify('Activa la iluminación antes de medir',true);return;}
    this.history.start();this.benchmark={kind:'shadows',phase:'warmup',index:0,last:0,records:this.modes.map(mode=>({mode,rafMs:[],cpuMs:[],shadowSubmissions:0})),before:this.radiance.shadows.diagnostics().submitted,prior:this.shadows.checked,priorDebug:this.debug.checked,remaining:20,sceneRevision:this.radiance.scene.getSpatialRevision(),signature:null};this.shadows.checked=false;this.debug.checked=false;this.lock(true);this.notify('Benchmark: sombras OFF / ON en caché / ON reconstruidas.');
  }
  startLightmapBenchmark(control:{get:()=>string;set:(mode:string)=>void;describe:()=>unknown}):void {
    this.startPrecomputedBenchmark('lightmaps',control);
  }
  startIndirectBenchmark(control:{get:()=>string;set:(mode:string)=>void;describe:()=>unknown}):void{this.startPrecomputedBenchmark('indirect',control);}
  startEnvironmentBenchmark(control:{get:()=>string;set:(mode:string)=>void;describe:()=>unknown}):void{this.startPrecomputedBenchmark('environment',control);}
  private startPrecomputedBenchmark(kind:'lightmaps'|'indirect'|'environment',control:{get:()=>string;set:(mode:string)=>void;describe:()=>unknown}):void{
    if(this.benchmark||!(kind==='lightmaps'?this.radiance.lightmaps.diagnostics().valid:kind==='indirect'?this.radiance.indirect.isValid:true)){this.notify('Construye iluminación precalculada válida antes de medir',true);return;}
    this.history.start();this.history.record(kind,{status:'RUNNING',kind},false);this.benchmark={kind,mapControl:control,priorMap:control.get(),phase:'warmup',index:0,last:0,records:[kind+'-off',kind+'-on'].map(mode=>({mode,rafMs:[],cpuMs:[],shadowSubmissions:0})),before:this.radiance.shadows.diagnostics().submitted,prior:this.shadows.checked,priorDebug:this.debug.checked,remaining:20,sceneRevision:this.radiance.scene.getSpatialRevision(),signature:null};
    control.set('off');this.debug.checked=false;this.lock(true);this.notify('Benchmark: '+kind+' OFF / ON');
  }
  private restoreBenchmark(b:NonNullable<LightingPreview['benchmark']>):void {this.shadows.checked=b.prior;this.debug.checked=b.priorDebug;if(b.mapControl&&b.priorMap!==undefined)b.mapControl.set(b.priorMap);}
  abortBenchmark(reason:string):void {const b=this.benchmark;if(!b)return;this.restoreBenchmark(b);this.history.record(b.kind,{status:'INCOMPLETE',kind:b.kind,reason,records:b.records},false);this.benchmark=null;this.lock(false);this.notify(reason,true);}
  private sampleBenchmark(now:number,cpuMs:number):void {
    const b=this.benchmark;if(!b)return;if(document.hidden||(b.last&&now-b.last>1000)){this.abortBenchmark(document.hidden?'Benchmark interrumpido: pestaña oculta':'Benchmark interrumpido: pausa RAF superior a 1000 ms');return;}
    const interval=b.last?now-b.last:null;b.last=now;if(interval===null)return;
    const record=b.records[b.index]!;
    if(b.phase==='warmup'){if(--b.remaining===0){b.phase='measure';b.remaining=90;if(b.mapControl)record.composition=b.mapControl.describe();b.before=this.radiance.shadows.diagnostics().submitted;}return;}
    record.rafMs.push(interval);record.cpuMs.push(cpuMs);if(--b.remaining>0)return;
    record.shadowSubmissions=this.radiance.shadows.diagnostics().submitted-b.before;b.index++;
    if(b.index>=b.records.length){const stats=(a:number[])=>{const s=[...a].sort((a,b)=>a-b);return {samples:s.length,p50Ms:s[Math.ceil(s.length*.5)-1],p95Ms:s[Math.ceil(s.length*.95)-1]};};const result={status:'COMPLETE',kind:b.kind,scope:'Same fixed scene/camera; RAF and CPU frame submission, not GPU time',resolution:[this.renderer.domElement.width,this.renderer.domElement.height],records:b.records.map(r=>({...r,raf:stats(r.rafMs),cpu:stats(r.cpuMs)}))};this.history.record(b.kind,result,true);this.restoreBenchmark(b);this.benchmark=null;this.lock(false);this.notify('Benchmark completado; copia el diagnóstico');return;}
    if(b.kind==='shadows')this.shadows.checked=true;else b.mapControl?.set(b.kind==='lightmaps'?'hybrid':'on');b.phase='warmup';b.remaining=20;b.last=0;
  }
  snapshot(){return {directEnabled:this.direct.checked,profile:this.profileName,lights:this.radiance.lights.list(),registry:this.radiance.lights.diagnostics(),shadows:this.radiance.shadows.diagnostics(),adapter:this.adapter.diagnostics(),benchmark:this.history.latest(),lastCompleteBenchmark:this.history.lastComplete('shadows'),lastCompleteLightmapBenchmark:this.history.lastComplete('lightmaps'),lastCompleteIndirectBenchmark:this.history.lastComplete('indirect'),lastCompleteEnvironmentBenchmark:this.history.lastComplete('environment')};}
  syncInitial(generation:number):void {this.adapter.sync(generation);}
  dispose():void {this.clearHelper();this.adapter.dispose();}
}
