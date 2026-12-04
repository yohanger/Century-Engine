export interface GlErrorRecord { stage: string; contextLost: boolean; lossExpected: boolean; complete: boolean; errors: { code: number; hex: string; expected: boolean }[] }
export class GlErrorTrace {
  constructor(gl: Pick<WebGL2RenderingContext, 'getError' | 'isContextLost' | 'NO_ERROR' | 'CONTEXT_LOST_WEBGL'>);
  readonly records: GlErrorRecord[];
  sample(stage: string, allowContextLoss?: boolean): GlErrorRecord;
  get pass(): boolean;
}
