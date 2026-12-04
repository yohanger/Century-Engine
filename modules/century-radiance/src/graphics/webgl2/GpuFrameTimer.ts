interface TimerExtension {TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number;}
/** Nonblocking, bounded whole-render GPU timings. The consumer must own the elapsed query target. */
export class GpuFrameTimer {
  private extension:TimerExtension|null;private active:{query:WebGLQuery;label:string}|null=null;
  private pending:{query:WebGLQuery;label:string}[]=[];private dropped=0;private disjoint=0;
  constructor(private readonly gl:WebGL2RenderingContext,private readonly pendingLimit=8){
    if(!Number.isSafeInteger(pendingLimit)||pendingLimit<1||pendingLimit>128)throw new RangeError('Invalid GPU query capacity');
    this.extension=gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null;
  }
  begin(label:string):boolean{
    const e=this.extension;if(!e||this.gl.isContextLost()||this.active)return false;
    if(this.pending.length>=this.pendingLimit||this.gl.getQuery(e.TIME_ELAPSED_EXT,this.gl.CURRENT_QUERY)){this.dropped++;return false;}
    const query=this.gl.createQuery();if(!query){this.dropped++;return false;}this.gl.beginQuery(e.TIME_ELAPSED_EXT,query);this.active={query,label};return true;
  }
  end():void{if(!this.active||!this.extension)return;this.gl.endQuery(this.extension.TIME_ELAPSED_EXT);this.pending.push(this.active);this.active=null;}
  poll():{label:string;ms:number}[]{
    const e=this.extension;if(!e||this.gl.isContextLost()||!this.pending.length)return [];
    if(this.gl.getParameter(e.GPU_DISJOINT_EXT)){this.disjoint++;for(const p of this.pending)this.gl.deleteQuery(p.query);this.pending=[];return [];}
    const results:{label:string;ms:number}[]=[];
    while(this.pending.length&&this.gl.getQueryParameter(this.pending[0]!.query,this.gl.QUERY_RESULT_AVAILABLE)){
      const p=this.pending.shift()!,ms=Number(this.gl.getQueryParameter(p.query,this.gl.QUERY_RESULT))/1e6;this.gl.deleteQuery(p.query);if(Number.isFinite(ms)&&ms>=0)results.push({label:p.label,ms});else this.dropped++;
    }return results;
  }
  reset():void{if(!this.gl.isContextLost()){this.end();for(const p of this.pending)this.gl.deleteQuery(p.query);}this.active=null;this.pending=[];this.extension=this.gl.isContextLost()?null:this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null;}
  diagnostics(){return {supported:!!this.extension,pending:this.pending.length,dropped:this.dropped,disjoint:this.disjoint};}
}
