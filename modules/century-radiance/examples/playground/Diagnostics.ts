export interface FrameMetrics {
  samples: number;
  fps: number;
  rafMs: number;
  renderCpuMs: number;
}

export class FrameMeter {
  private last: number | null = null;
  private start: number | null = null;
  private count = 0;
  private elapsed = 0;
  private cpu = 0;

  reset(): void { this.last = this.start = null; this.count = this.elapsed = this.cpu = 0; }

  sample(now: number, renderCpuMs: number): FrameMetrics | null {
    if (!Number.isFinite(now) || !Number.isFinite(renderCpuMs) || renderCpuMs < 0) return null;
    if (this.last === null || this.start === null || now <= this.last || now - this.last > 1000) {
      this.reset(); this.last = this.start = now; return null;
    }
    this.elapsed += now - this.last;
    this.last = now;
    this.count++;
    this.cpu += renderCpuMs;
    if (now - this.start < 500) return null;
    const result = { samples: this.count, fps: this.count * 1000 / this.elapsed, rafMs: this.elapsed / this.count, renderCpuMs: this.cpu / this.count };
    this.start = now; this.count = this.elapsed = this.cpu = 0;
    return result;
  }
}

export interface LogEntry { timestamp: string; level: 'Info' | 'Error'; message: string }
export class OperationLog {
  private entries: LogEntry[] = [];
  constructor(private readonly capacity = 200) {}
  add(level: LogEntry['level'], message: string, timestamp = new Date().toISOString()): void {
    this.entries.push({ timestamp, level, message });
    if (this.entries.length > this.capacity) this.entries.shift();
  }
  clear(): void { this.entries = []; }
  snapshot(): LogEntry[] { return this.entries.map(entry => ({ ...entry })); }
  text(): string { return this.entries.map(entry => `[${entry.timestamp}] [${entry.level}] ${entry.message}`).join('\n'); }
}

export function diagnosticJson(snapshot: object): string { return JSON.stringify(snapshot, null, 2); }
export function diagnosticFilename(timestamp: string): string { return `century-radiance-${timestamp.replace(/[:.]/g, '-')}.json`; }

export async function copyText(text: string, doc: Document, clipboard?: Pick<Clipboard, 'writeText'>): Promise<void> {
  if (clipboard) {
    try { await clipboard.writeText(text); return; } catch { /* Fall back to the document clipboard. */ }
  }
  const active = doc.activeElement;
  const field = doc.createElement('textarea');
  field.value = text;
  field.style.position = 'fixed';
  field.style.left = '-9999px';
  field.readOnly = true;
  doc.body.append(field);
  try {
    field.select();
    if (!doc.execCommand('copy')) throw new Error('El navegador no permitió copiar.');
  } finally {
    field.remove();
    if (active instanceof HTMLElement) active.focus();
  }
}

export class BenchmarkHistory {
  private attempt:object|null=null;
  private complete=new Map<string,object>();
  start():void{this.attempt=null;}
  record(kind:string,value:object,successful:boolean):void{this.attempt=structuredClone(value);if(successful)this.complete.set(kind,structuredClone(value));}
  latest():object|null{return this.attempt?structuredClone(this.attempt):null;}
  lastComplete(kind:string):object|null{const value=this.complete.get(kind);return value?structuredClone(value):null;}
}

export interface BenchmarkSignature {readonly generation:number;readonly resolution:readonly number[];readonly camera:readonly number[];readonly scene:readonly number[];readonly configuration:readonly (number|string|boolean)[];readonly publication:readonly (number|boolean)[];}
export function benchmarkDifference(before:BenchmarkSignature,after:BenchmarkSignature):string|null {
  const changes:string[]=[];
  for(const [key,label] of [['generation','generación WebGL'],['resolution','resolución'],['camera','cámara'],['scene','revisión de escena'],['configuration','configuración'],['publication','publicación de recursos']] as const){if(JSON.stringify(before[key])!==JSON.stringify(after[key]))changes.push(label);}
  return changes.length?changes.join(', '):null;
}
