export type RevisionToken=number|string|boolean|null;
interface Stage {calls:number;totalMs:number;maxMs:number;lastMs:number;}
/** Consumer-owned revision snapshot; work only runs when an input revision changes. */
export class RevisionWork {
  private previous:readonly RevisionToken[]|null=null;private frames=0;private updates=0;private skips=0;private stages=new Map<string,Stage>();
  constructor(private readonly now:()=>number=()=>performance.now()){}
  measure<T>(stage:string,fn:()=>T):T{const start=this.now();try{return fn();}finally{const elapsed=this.now()-start,s=this.stages.get(stage)??{calls:0,totalMs:0,maxMs:0,lastMs:0};s.calls++;s.totalMs+=elapsed;s.maxMs=Math.max(s.maxMs,elapsed);s.lastMs=elapsed;this.stages.set(stage,s);}}
  run(read:()=>readonly RevisionToken[],work:()=>void):boolean{
    this.frames++;const next=this.measure('revisionCheck',read);if(this.previous&&next.length===this.previous.length&&next.every((v,i)=>Object.is(v,this.previous![i]))){this.skips++;return false;}
    this.previous=null;this.updates++;this.measure('update',work);this.previous=[...this.measure('revisionCommit',read)];return true;
  }
  invalidate():void{this.previous=null;}
  diagnostics(){return {frames:this.frames,updates:this.updates,skips:this.skips,stages:Object.fromEntries([...this.stages].map(([k,v])=>[k,{...v,meanMs:v.totalMs/v.calls}]))};}
}
