export const gameplayPhases=[
  {name:'rest',motion:'none',shadows:true,environment:true},
  {name:'camera',motion:'camera',shadows:true,environment:true},
  {name:'door',motion:'door',shadows:true,environment:true},
  {name:'multi-on',motion:'multi',shadows:true,environment:true},
  {name:'multi-shadows-off',motion:'multi',shadows:false,environment:true},
  {name:'multi-environment-off',motion:'multi',shadows:true,environment:false},
] as const;
export type GameplaySample={rafMs:number;refitCpuMs:number;motionCpuMs:number;lightingCpuMs:number;compositionCpuMs:number;renderCpuMs:number;shadowSubmissions:number;incrementalPrimitives:number;fullUpdates:number};
export type GameplayTimingPolicy={warmupRestarts:number;retainLongMeasuredIntervals:boolean};
export class GameplayTrial {
  readonly records=gameplayPhases.map(p=>({phase:p.name,samples:[] as GameplaySample[],gpuMs:[] as number[]}));
  private phase=0;private frame=0;private last:number|null=null;private reason:string|null=null;
  private timingEvents:{phase:string;frame:number;previous:number|null;now:number;intervalMs:number|null;action:string}[]=[];private restarts=0;private droppedTimingEvents=0;
  constructor(readonly id:number,private readonly warmup=20,private readonly samples=90,private readonly timing:GameplayTimingPolicy={warmupRestarts:0,retainLongMeasuredIntervals:false}){}
  get running(){return this.phase<gameplayPhases.length&&!this.reason;}
  get current(){return gameplayPhases[this.phase];}
  get step(){return this.frame;}
  get progress(){return (this.phase*(this.warmup+this.samples)+this.frame)/(gameplayPhases.length*(this.warmup+this.samples));}
  get label(){return this.running&&this.frame>=this.warmup?`${this.id}:${this.phase}`:null;}
  sample(now:number,values:Omit<GameplaySample,'rafMs'>):void{
    if(!this.running)return;
    const dt=this.last===null?null:now-this.last;
    const note=(action:string)=>{if(this.timingEvents.length<128)this.timingEvents.push({phase:this.current!.name,frame:this.frame,previous:this.last,now,intervalMs:dt,action});else this.droppedTimingEvents++;};
    if(!Number.isFinite(now)||(dt!==null&&(!Number.isFinite(dt)||dt<=0))){note('abort-invalid');this.abort('intervalo RAF inválido');return;}
    if(dt!==null&&dt>1000){
      if(this.frame<this.warmup&&this.restarts<this.timing.warmupRestarts){note('restart-warmup');this.restarts++;this.frame=0;this.last=null;return;}
      if(this.frame<this.warmup||!this.timing.retainLongMeasuredIntervals){note('abort-gap');this.abort('intervalo RAF inválido');return;}
      note('retain-measured-gap');
    }
    this.last=now;
    if(this.frame>=this.warmup&&dt!==null)this.records[this.phase]!.samples.push({...values,rafMs:dt});
    if(++this.frame>=this.warmup+this.samples){this.phase++;this.frame=0;this.last=null;this.restarts=0;}
  }
  addGpu(label:string,ms:number):void{const [run,phase]=label.split(':').map(Number);if(run!==this.id||!Number.isInteger(phase)||!Number.isFinite(ms)||ms<0)return;const r=this.records[phase!];if(r&&r.gpuMs.length<this.samples)r.gpuMs.push(ms);}
  abort(reason:string):void{if(this.running)this.reason=reason;}
  snapshot(){const stats=(a:number[])=>{if(!a.length)return null;const sorted=[...a].sort((a,b)=>a-b);return {samples:a.length,p50:sorted[Math.ceil(a.length*.5)-1],p95:sorted[Math.ceil(a.length*.95)-1]};};const complete=!this.reason&&!this.running;const baseline=this.records[3]!,shadows=this.records[4]!,environment=this.records[5]!,valid=(r:typeof baseline)=>r.samples.length===this.samples&&r.gpuMs.length===this.samples;const compare=(other:typeof baseline)=>complete&&valid(baseline)&&valid(other)?{reference:baseline.phase,comparison:other.phase,deltaP50Ms:stats(baseline.gpuMs)!.p50!-stats(other.gpuMs)!.p50!,deltaP95Ms:stats(baseline.gpuMs)!.p95!-stats(other.gpuMs)!.p95!}:null;return {gpuComparisons:{shadows:compare(shadows),environment:compare(environment)},status:this.reason?'ABORTED':this.running?'RUNNING':'COMPLETE',reason:this.reason,progress:this.progress,timingEvents:this.timingEvents.map(e=>({...e})),droppedTimingEvents:this.droppedTimingEvents,gpuCoverage:this.records.map(r=>({phase:r.phase,expected:r.samples.length,received:r.gpuMs.length})),phases:this.records.map(r=>({phase:r.phase,samples:r.samples.length,rafMaxMs:r.samples.length?Math.max(...r.samples.map(s=>s.rafMs)):null,raf:stats(r.samples.map(s=>s.rafMs)),refitCpu:stats(r.samples.map(s=>s.refitCpuMs)),motionCpu:stats(r.samples.map(s=>s.motionCpuMs)),lightingCpu:stats(r.samples.map(s=>s.lightingCpuMs)),compositionCpu:stats(r.samples.map(s=>s.compositionCpuMs)),renderCpu:stats(r.samples.map(s=>s.renderCpuMs)),gpuRender:stats(r.gpuMs),shadowSubmissions:r.samples.reduce((n,s)=>n+s.shadowSubmissions,0),incrementalPrimitives:r.samples.reduce((n,s)=>n+s.incrementalPrimitives,0),fullUpdates:r.samples.reduce((n,s)=>n+s.fullUpdates,0)}))};}
}
