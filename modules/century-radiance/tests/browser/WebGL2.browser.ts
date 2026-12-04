import { visualQA } from './Visual.browser.js';
import { environmentQA } from './Environment.browser.js';
import { indirectQA } from './Indirect.browser.js';
import { staticDiffuseQA } from './StaticDiffuse.browser.js';
import { lightmapsQA } from './Lightmaps.browser.js';
import { lightingQA } from './Lighting.browser.js';
import { CenturyRadiance, WebGL2Backend, bakeSettings, type WorkerEndpoint } from '../../src/index.js';

interface Check { name: string; pass: boolean; detail: string }
const checks: Check[] = [];
const traceEnabled = new URLSearchParams(location.search).get('trace') === '1';
const check = (name: string, pass: boolean, detail: string): void => { checks.push({ name, pass, detail }); };
const waitFor = async (predicate: () => boolean, timeoutMs = 5000): Promise<void> => {
  const start = performance.now();
  while (!predicate()) {
    if (performance.now() - start > timeoutMs) throw new Error('Timed out waiting for browser state');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

let radiance: CenturyRadiance | null = null;
let graphics: {renderer:string;vendor:string;unmaskedRenderer:string|null}|null=null;

try {
  const canvas = document.querySelector<HTMLCanvasElement>('#qa-canvas');
  if (!canvas) throw new Error('QA canvas missing');
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error('WebGL 2 unavailable');
  const debug=gl.getExtension('WEBGL_debug_renderer_info');graphics={renderer:String(gl.getParameter(gl.RENDERER)),vendor:String(gl.getParameter(gl.VENDOR)),unmaskedRenderer:debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):null};
  const instance = new CenturyRadiance(new WebGL2Backend(gl), {
    workerFactory: () => new Worker(new URL('../../src/workers/RadianceWorker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerEndpoint,
  });
  radiance = instance;
  const read = gl.createFramebuffer();
  const draw = gl.createFramebuffer();
  const unpack = gl.createBuffer();
  const tex0 = gl.createTexture();
  const tex1 = gl.createTexture();
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, read);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, draw);
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, unpack);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, tex1);
  const caps = await instance.initialize();
  const preserved = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) === read &&
    gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) === draw &&
    gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING) === unpack &&
    gl.getParameter(gl.ACTIVE_TEXTURE) === gl.TEXTURE1 &&
    gl.getParameter(gl.TEXTURE_BINDING_2D) === tex1;
  gl.activeTexture(gl.TEXTURE0);
  check('consumer-state-isolation', preserved && gl.getParameter(gl.TEXTURE_BINDING_2D) === tex0 && gl.getError() === gl.NO_ERROR, 'READ/DRAW, unpack buffer and texture units');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE0);
  gl.deleteFramebuffer(read); gl.deleteFramebuffer(draw); gl.deleteBuffer(unpack); gl.deleteTexture(tex0); gl.deleteTexture(tex1);
  const shader = gl.createShader(gl.VERTEX_SHADER);
  if (!shader) throw new Error('Shader allocation failed');
  gl.shaderSource(shader, '#version 300 es\nvoid main(){ gl_Position=vec4(0.0); }');
  gl.compileShader(shader);
  check('glsl-compile', Boolean(gl.getShaderParameter(shader, gl.COMPILE_STATUS)), gl.getShaderInfoLog(shader) ?? 'compiled');
  gl.deleteShader(shader);
  check('webgl2-context', caps.webgl2, `${caps.vendor} · ${caps.renderer}`);
  check('glsl-es-300', caps.shadingLanguageVersion.includes('3.00'), caps.shadingLanguageVersion);
  check('diagnostic-framebuffer', instance.getDiagnostics().backend.framebufferFailures === 0, JSON.stringify(instance.getDiagnostics().backend));

  const input = new Uint8Array([11, 22, 33, 44]).buffer;
  const transfer = instance.runWorkerDiagnostic(input, { chunkBytes: 2 });
  check('transfer-detaches-input', input.byteLength === 0, `input.byteLength=${input.byteLength}`);
  const result = await transfer;
  check('worker-roundtrip', result.bytes === 4 && result.buffer.byteLength === 4, `bytes=${result.bytes}`);

  const controller = new AbortController();
  const cancellation = instance.runWorkerDiagnostic(new ArrayBuffer(16 * 1024 * 1024), {
    signal: controller.signal,
    chunkBytes: 64 * 1024,
    delayMs: 1,
  });
  setTimeout(() => controller.abort(), 10);
  let cancelled = false;
  try { await cancellation; } catch (error) { cancelled = error instanceof Error && 'code' in error && error.code === 'WORKER_CANCELLED'; }
  check('worker-cancellation', cancelled, `cancelled=${cancelled}`);

  const spatial=instance.scene;
  const positions=[-1,-1,0,1,-1,0,1,1,0,-1,1,0], indices=[0,1,2,0,2,3];
  await spatial.setGeometryAsync('plane',{positions,indices});
  check('spatial-worker-build',spatial.diagnostics().workerBuilds===1,'Worker published BLAS');
  spatial.setMaterial('test',{color:[1,1,1],roughness:0.5,metalness:0});
  const matrix=(x:number)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,0,0,1];
  spatial.setPrimitive({id:'a',geometryId:'plane',materialId:'test',transform:matrix(0),mobility:'Static'});
  spatial.setPrimitive({id:'b',geometryId:'plane',materialId:'test',transform:matrix(4),mobility:'Movable'});
  const before=spatial.diagnostics();
  check('spatial-shared-geometry',before.geometries===1&&before.primitives===2&&before.uniqueTriangles===2&&before.instanceTriangles===4,'one BLAS, two instances');
  spatial.updateTransform('b',matrix(8));const after=spatial.diagnostics();
  check('spatial-refit-and-ray',after.blasBuilds===before.blasBuilds&&after.tlasBuilds===before.tlasBuilds&&after.refits===1&&after.staticRevision===before.staticRevision&&spatial.raycast([8,0,5],[0,0,-1])?.primitiveId==='b','refit and actual hit');
  const region=spatial.queryRegion([8,0,0],true);
  check('spatial-region',region.primitives.includes('b')&&region.microchunks.length>0&&region.microchunks.every(r=>r.primitives.length>0),'occupied microchunks only');

  instance.lights.set({id:'restore-test',kind:'Directional',mobility:'Static',position:[0,5,0],direction:[0,-1,0],color:[1,1,1],intensity:1,range:10,innerAngle:.2,outerAngle:.5,enabled:true,castShadow:true,shadowExtent:10,shadowBias:0,shadowNormalBias:0,priority:1});
  const bake=instance.lightmass;
  const dark=await bake.build(bakeSettings('Preview',{samples:8,rays:4,bounces:1}));
  check('lightmass-worker-publish',bake.diagnostics().valid&&dark.samples.length===8,'Worker result published');
  check('lightmass-dark-plane',dark.samples.every(s=>[...s.direct,...s.indirect].every(v=>v===0)),'parallel directional source, no artificial energy');
  spatial.updateTransform('b',matrix(9));
  check('lightmass-movable-stability',bake.diagnostics().valid&&bake.diagnostics().builds===1,'movable transform did not invalidate bake');
  const abort=new AbortController();
  let bakeCancelled=false;
  try {await bake.build(bakeSettings('Preview',{samples:32,rays:16}),{signal:abort.signal,onProgress:f=>{if(f>=.05)abort.abort();}});}catch(error){bakeCancelled=error instanceof Error&&'code' in error&&error.code==='WORKER_CANCELLED';}
  check('lightmass-cancel-preserves-result',bakeCancelled&&bake.diagnostics().published===1&&bake.diagnostics().valid,'cancelled request not published');
  spatial.updateTransform('a',matrix(1));
  check('lightmass-stale-no-auto-build',!bake.diagnostics().valid&&bake.diagnostics().builds===2,'static revision invalidated without auto bake');
  spatial.updateTransform('b',matrix(8));
  const shadowBefore=instance.shadows.plan()[0]!;instance.shadows.acknowledge(shadowBefore.id,shadowBefore.token);
  const loseContext = gl.getExtension('WEBGL_lose_context');
  if (loseContext) {
    loseContext.loseContext();
    await waitFor(() => instance.getDiagnostics().state === 'context-lost');
    check('context-loss-observed', true, `losses=${instance.getDiagnostics().contextLosses}`);
    loseContext.restoreContext();
    await waitFor(() => instance.getDiagnostics().state === 'ready', 10000);
    check('context-restored', true, `generation=${instance.getDiagnostics().generation}`);
    check('lighting-context-invalidation',instance.lights.get('restore-test')!==undefined&&instance.shadows.plan()[0]?.needsUpdate===true,'CPU light retained; shadow invalidated');
    check('spatial-survives-context-loss',spatial.raycast([8,0,5],[0,0,-1])?.primitiveId==='b','CPU registry remains resident');
  } else {
    check('context-loss-extension', false, 'WEBGL_lose_context unavailable');
  }

  await instance.reset();
  check('lightmass-reset-clears',instance.lightmass.getResult()===null&&instance.lightmass.diagnostics().state==='idle','CPU bake state reset');
  check('lighting-reset-clears',instance.lights.diagnostics().lights===0&&instance.shadows.plan().length===0,'CPU lights and plan reset');
  check('spatial-reset-clears',spatial.diagnostics().primitives===0&&spatial.diagnostics().geometries===0,'CPU scene reset');
  check('reset-releases-resources', instance.getDiagnostics().backend.liveResources === 0, JSON.stringify(instance.getDiagnostics().backend));
  await instance.initialize();
  instance.dispose();
  check('dispose-releases-resources', instance.getDiagnostics().backend.liveResources === 0, JSON.stringify(instance.getDiagnostics().backend));
  lightingQA(check);
  await lightmapsQA(check);
  await staticDiffuseQA(check,traceEnabled);
  await indirectQA(check);
  await environmentQA(check,traceEnabled);
  await visualQA(check,new URLSearchParams(location.search).get('visualBench')==='1');
} catch (error) {
  check('unexpected-error', false, error instanceof Error ? `${error.name}: ${error.message}` : String(error));
  radiance?.dispose();
}

const report = {
  pass: checks.every((item) => item.pass),
  traceEnabled,
  userAgent: navigator.userAgent,
  graphics,
  checks,
};
document.querySelector<HTMLElement>('#qa-output')!.textContent = JSON.stringify(report, null, 2);
await fetch('/__qa_result', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(report) });
