export interface CaptureEvent {readonly stage:string;readonly face:number|null;readonly errors:readonly number[];readonly framebufferStatus?:number;readonly object?:string;}
export interface CaptureAttempt {readonly id:number;readonly capture:string;readonly generation:number;readonly status:'PASS'|'FAIL';readonly durationMs:number;readonly error:string|null;readonly events:readonly CaptureEvent[];readonly droppedEvents:number;}
/** Retain bounded completed attempts independently of GPU resource lifetime. */
export class CaptureHistory {
  private attempts:CaptureAttempt[]=[];private sequence=0;private failures=0;private lastFailure:CaptureAttempt|null=null;
  constructor(private readonly capacity=24,private readonly eventLimit=128){}
  run<T>(capture:string,generation:number,operation:(report:(event:CaptureEvent)=>void)=>T):T{
    const id=++this.sequence,start=performance.now(),events:CaptureEvent[]=[];let droppedEvents=0,error:string|null=null,failed=false;
    try{return operation(event=>{if(events.length<this.eventLimit||event.errors.length){if(events.length>=this.eventLimit){events.shift();droppedEvents++;}events.push({...event,errors:[...event.errors]});}else droppedEvents++;});}
    catch(e){failed=true;error=e instanceof Error?e.message:String(e);throw e;}
    finally{const attempt:CaptureAttempt={id,capture,generation,status:failed?'FAIL':'PASS',durationMs:performance.now()-start,error,events,droppedEvents};this.attempts.push(attempt);if(this.attempts.length>this.capacity)this.attempts.shift();if(failed){this.failures++;this.lastFailure=attempt;}}
  }
  latest():CaptureAttempt|null{return this.attempts.length?structuredClone(this.attempts[this.attempts.length-1]!):null;}
  diagnostics(){return {total:this.sequence,failures:this.failures,lastFailure:structuredClone(this.lastFailure),attempts:structuredClone(this.attempts)};}
}
