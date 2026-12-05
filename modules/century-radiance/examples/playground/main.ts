import { VisualPreview } from './VisualPreview.js';
import { GameplayTrial } from './GameplayTrial.js';
import { EnvironmentPreview } from './EnvironmentPreview.js';
import { IndirectPreview } from './IndirectPreview.js';
import * as THREE from 'three';
import { LightmapPreview } from './LightmapPreview.js';
import { LightmassPreview } from './LightmassPreview.js';
import { LightingPreview } from './LightingPreview.js';
import { SpatialPreview, type SpatialMode } from './SpatialPreview.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FrameMeter, OperationLog, diagnosticJson, diagnosticFilename, copyText, type FrameMetrics } from './Diagnostics.js';
import { CenturyRadiance, WebGL2Backend, GpuFrameTimer, RevisionWork, type RevisionToken, type WorkerEndpoint } from '../../src/index.js';

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Required element is missing: ${selector}`);
  return element;
}

const canvas = requireElement<HTMLCanvasElement>('#viewport');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
if (!gl) {
  const error = requireElement<HTMLElement>('#viewport-error');
  error.hidden = false; error.textContent = 'WebGL 2 no está disponible en este navegador.';
  requireElement<HTMLElement>('#status').textContent = 'WebGL 2 no disponible';
  requireElement<HTMLElement>('.status').classList.add('failed');
  throw new Error('WebGL 2 is required');
}

const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101820);
scene.fog = new THREE.Fog(0x101820, 10, 32);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
camera.position.set(8, 6, 10);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.5, 0);
controls.enableDamping = true;

const material = (color: number, roughness = 0.65, metalness = 0.05) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const unitBox = new THREE.BoxGeometry(1,1,1);
const box = (name: string, size: [number, number, number], position: [number, number, number], color: number) => {
  const mesh = new THREE.Mesh(unitBox, material(color));
  mesh.scale.set(...size);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
};

box('Suelo', [12, 0.25, 10], [0, -0.125, 0], 0x48545a);
box('Pared posterior', [12, 4, 0.25], [0, 2, -5], 0x667078);
box('Pared lateral', [0.25, 4, 10], [-6, 2, 0], 0x5a656c);
box('Cubo', [2.2, 2.2, 2.2], [-2.2, 1.1, -1.2], 0xa9643c);
box('Columna', [1.3, 3.5, 1.3], [2.4, 1.75, -2.1], 0x327c88);
box('Bloque', [2.6, 0.8, 1.8], [1.8, 0.4, 2.1], 0x7f8261);

const mobile=box('Objeto móvil SH',[.65,.65,.65],[-3.8,1.1,3.8],0xbfc0c1);
const doorPivot = new THREE.Group();
doorPivot.name = 'Puerta';
doorPivot.position.set(-0.1, 0, -4.82);
const door = new THREE.Mesh(unitBox, material(0x6f402a, 0.7));
door.scale.set(2,3.2,0.16);
door.position.set(1, 1.6, 0);
door.castShadow = true;
door.receiveShadow = true;
doorPivot.add(door);
scene.add(doorPivot);

const radiance = new CenturyRadiance(new WebGL2Backend(gl), {
  workerFactory: () => new Worker(new URL('../../src/workers/RadianceWorker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerEndpoint,
});

const lighting = new LightingPreview(radiance,scene,renderer,requireElement<HTMLElement>('#lighting-inspector'),(message,error=false)=>{log(error?'Error':'Info',message);feedback.textContent=message;});
lighting.syncInitial(0);
const spatial = new SpatialPreview(radiance.scene,scene,door,[mobile]);
const lightmass = new LightmassPreview(radiance.lightmass,scene,requireElement<HTMLElement>('#lightmass-inspector'),()=>!busy && spatial.isReady && radiance.getDiagnostics().state==='ready' && !lighting.benchmarking && radiance.lightmaps.diagnostics().state!=='building'&&!radiance.indirect.isBuilding,(message,error=false)=>{log(error?'Error':'Info',message);feedback.textContent=message;});
const lightmaps = new LightmapPreview(radiance,spatial.lightmapMeshes,renderer,requireElement<HTMLElement>('#lightmap-inspector'),()=>!busy&&spatial.isReady&&radiance.getDiagnostics().state==='ready'&&!lighting.benchmarking&&radiance.lightmass.diagnostics().state!=='building'&&!radiance.indirect.isBuilding,(message,error=false)=>{log(error?'Error':'Info',message);feedback.textContent=message;},control=>lighting.startLightmapBenchmark(control),()=>lighting.benchmarking);
const indirect=new IndirectPreview(radiance,scene,[door,mobile],requireElement<HTMLElement>('#indirect-inspector'),mobile,()=>!busy&&spatial.isReady&&radiance.getDiagnostics().state==='ready'&&!lighting.benchmarking&&!radiance.indirect.isBuilding&&radiance.lightmass.diagnostics().state!=='building'&&radiance.lightmaps.diagnostics().state!=='building',(message,error=false)=>{log(error?'Error':'Info',message);feedback.textContent=message;},control=>lighting.startIndirectBenchmark(control),()=>lighting.benchmarking,x=>{lighting.abortBenchmark('Benchmark interrumpido: objeto móvil');mobile.position.x=x;spatial.syncMovable(mobile);});
const environment=new EnvironmentPreview(radiance,renderer,scene,spatial.lightmapMeshes,requireElement<HTMLElement>('#environment-inspector'),()=>!busy&&spatial.isReady&&radiance.getDiagnostics().state==='ready'&&!lighting.benchmarking&&!radiance.indirect.isBuilding&&radiance.lightmass.diagnostics().state!=='building'&&radiance.lightmaps.diagnostics().state!=='building',(message,error=false)=>{log(error?'Error':'Info',message);feedback.textContent=message;},control=>lighting.startEnvironmentBenchmark({...control,describe:()=>({...control.describe() as object,compositionRuntime:compositionWork.diagnostics()})}));
const visual=new VisualPreview(renderer,requireElement<HTMLElement>('#visual-inspector'),(message,error=false)=>{log(error?'Error':'Info',message);feedback.textContent=message;},mesh=>indirect.isBound(mesh));
const spatialMode = requireElement<HTMLSelectElement>('#spatial-mode');
const spatialPanel = requireElement<HTMLElement>('#spatial-diagnostics');
const regionButton = requireElement<HTMLButtonElement>('#region');
const rayButton = requireElement<HTMLButtonElement>('#ray');
const status = requireElement<HTMLElement>('#status');
const statusContainer = requireElement<HTMLElement>('.status');
const capabilities = requireElement<HTMLElement>('#capabilities');
const diagnostics = requireElement<HTMLElement>('#diagnostics');
const performancePanel = requireElement<HTMLElement>('#performance');
const logPanel = requireElement<HTMLElement>('#log');
const feedback = requireElement<HTMLElement>('#feedback');
const workerButton = requireElement<HTMLButtonElement>('#worker');
const resetButton = requireElement<HTMLButtonElement>('#reset');
const copyButton = requireElement<HTMLButtonElement>('#copy');
const exportButton = requireElement<HTMLButtonElement>('#export');
const doorButton = requireElement<HTMLButtonElement>('#door');
const objects = requireElement<HTMLUListElement>('#objects');
const selection = requireElement<HTMLElement>('#selection');
const operationLog = new OperationLog();
const frameMeter = new FrameMeter();
const compositionWork = new RevisionWork();
let compositionCursor=-1,compositionGlobal:readonly RevisionToken[]|null=null;let incrementalFrames=0,fullFrames=0,incrementalPrimitives=0;
let metrics: FrameMetrics | null = null;
let busy = false;
let doorOpen = false;
let selected: THREE.Object3D | null = null;
let outline: THREE.BoxHelper | null = null;
let frameId = 0;
let lastState = '';
let latestJson = '';
const gpuTimer=new GpuFrameTimer(gl);let gameplay:GameplayTrial|null=null,gameplayId=0;
const gameplayButton=requireElement<HTMLButtonElement>('#gameplay-benchmark'),gameplayStatus=requireElement<HTMLOutputElement>('#gameplay-status'),envMode=requireElement<HTMLSelectElement>('#environment-mode');
let gameplayPrior:{door:number;mobile:number;camera:THREE.Vector3;target:THREE.Vector3;shadows:boolean;environment:string;signature:string}|null=null;
function gameplaySignature():string{const maps=radiance.lightmaps.diagnostics(),env=environment.adapterDiagnostics();return JSON.stringify([canvas.width,canvas.height,radiance.scene.getStaticRevision(),radiance.lights.getRevision(),radiance.shadows.configurationKey(),radiance.reflections.diagnostics().revision,maps.published,maps.valid,radiance.indirect.publicationCount,radiance.indirect.isValid,env.captureBuilds,env.captureImports,env.visibilityBuilds,lightmaps.modeValue,indirect.modeValue]);}
function finishGameplay(reason?:string):void{if(!gameplayPrior)return;if(reason)gameplay?.abort(reason);const p=gameplayPrior;gameplayPrior=null;doorPivot.rotation.y=p.door;mobile.position.x=p.mobile;if(spatial.isReady&&radiance.getDiagnostics().state==='ready'){spatial.syncDoor();spatial.syncMovable(mobile);}camera.position.copy(p.camera);controls.target.copy(p.target);controls.update();lighting.shadowPreview=p.shadows;envMode.value=p.environment;lighting.lockGameplay(false);busy=false;gameplayButton.textContent='Medir gameplay (6 fases)';gameplayStatus.textContent=(gameplay?.snapshot().status??'')+(gpuTimer.diagnostics().pending?' · GPU pendiente':'');log(reason?'Error':'Info',reason?'Gameplay benchmark: '+reason:'Gameplay benchmark completado');showDiagnostics();}
gameplayButton.addEventListener('click',()=>{if(gameplayPrior){finishGameplay('cancelado');return;}if(gpuTimer.diagnostics().pending){log('Error','Gameplay: espera a que finalicen las consultas GPU');return;}if(busy||radiance.lightmass.diagnostics().state==='building'||radiance.lightmaps.diagnostics().state==='building'||radiance.indirect.isBuilding||lighting.benchmarking||!spatial.isReady||radiance.getDiagnostics().state!=='ready'||envMode.value!=='on'||!environment.benchmarkReady()||!radiance.lights.isEnabled()||environment.adapterDiagnostics().registeredCaptures===0){log('Error','Gameplay: activa iluminación, Environment y construye capturas vigentes');return;}gameplayPrior={door:doorPivot.rotation.y,mobile:mobile.position.x,camera:camera.position.clone(),target:controls.target.clone(),shadows:lighting.shadowPreview,environment:envMode.value,signature:gameplaySignature()};gameplay=new GameplayTrial(++gameplayId,20,90,{warmupRestarts:3,retainLongMeasuredIntervals:true});busy=true;lighting.lockGameplay(true);gameplayButton.textContent='Cancelar gameplay benchmark';showDiagnostics();gameplayButton.disabled=false;});


function log(level: 'Info' | 'Error', message: string): void {
  operationLog.add(level, message);
  logPanel.textContent = operationLog.text();
  logPanel.scrollTop = logPanel.scrollHeight;
}
function rows(target: HTMLElement, values: Array<[string, string]>): void {
  const fragment = document.createDocumentFragment();
  for (const [key, value] of values) {
    const dt = document.createElement('dt'); dt.textContent = key;
    const dd = document.createElement('dd'); dd.textContent = value; dd.title = value;
    fragment.append(dt, dd);
  }
  target.replaceChildren(fragment);
}
function setStatus(message: string, kind: 'ready' | 'failed' | 'busy'): void {
  status.textContent = message;
  statusContainer.className = `status ${kind}`;
}
function updateControls(): void {
  const state = radiance.getDiagnostics().state;
  workerButton.disabled = busy || state !== 'ready';
  resetButton.disabled = busy || state === 'disposed' || state === 'context-lost';
  spatialMode.disabled = !spatial.isReady || busy;
  regionButton.disabled = !spatial.isReady || busy; rayButton.disabled = !spatial.isReady || busy;
  doorButton.disabled=busy;
  copyButton.disabled = false; exportButton.disabled = false;
}
function snapshot() {
  return {
    schema: 'century-radiance-playground-diagnostics/v1',
    timestamp: new Date().toISOString(),
    radiance: radiance.getDiagnostics(),
    spatial: spatial.snapshot(),
    lighting: lighting.snapshot(),
    lightmass: radiance.lightmass.diagnostics(),
    lightmaps: lightmaps.snapshot(),
    indirect:indirect.snapshot(),
    environment:environment.snapshot(),
    gameplayBenchmark:gameplay?.snapshot()??null,gpuTimer:gpuTimer.diagnostics(),visualComposition:visual.diagnostics(),
    compositionRuntime:{...compositionWork.diagnostics(),incrementalFrames,fullFrames,incrementalPrimitives},
    playground: { lighting: 'Century Radiance direct authority / Three.js PBR + hybrid lightmaps + indirect SH + environment', doorOpen, selected: selected?.name ?? null, viewport: { width: canvas.width, height: canvas.height },
      performance: { frames: metrics, gpuTimeMs: null, gpuMemoryBytes: null, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures } },
    log: operationLog.snapshot(),
  };
}
function showDiagnostics(): void {
  const report = snapshot();
  const caps = report.radiance.capabilities;
  rows(capabilities, caps ? [
    ['Backend', report.radiance.backend.name], ['Renderer', caps.renderer], ['GLSL', caps.shadingLanguageVersion],
    ['HDR target', caps.diagnosticHdrFormat ?? 'No'], ['Timer query', caps.timerQuery ? 'Disponible' : 'No'],
    ['OffscreenCanvas', caps.offscreenCanvas ? 'Disponible' : 'No'], ['Recursos propios', String(report.radiance.backend.liveResources)],
  ] : [['Estado', report.radiance.state]]);
  const spatialData=report.spatial.registry;
  rows(spatialPanel,[['Geometrías / instancias',`${spatialData.geometries} / ${spatialData.primitives}`],['Triángulos únicos / instanciados',`${spatialData.uniqueTriangles} / ${spatialData.instanceTriangles}`],['Nodos BLAS / TLAS',`${spatialData.blasNodes} / ${spatialData.tlasNodes}`],['Builds BLAS / TLAS',`${spatialData.blasBuilds} / ${spatialData.tlasBuilds}`],['Refits / nodos',`${spatialData.refits} / ${spatialData.refitNodes}`],['Regiones / microchunks',`${spatialData.regions} / ${spatialData.microchunks}`],['Revisión / estática',`${spatialData.revision} / ${spatialData.staticRevision}`],['Consultas rayos / volumen',`${spatialData.rays} / ${spatialData.volumeQueries}`],['Build acumulado',`${spatialData.buildMs.toFixed(2)} ms`],['Refit acumulado',`${spatialData.refitMs.toFixed(2)} ms`]]);
  const l=report.lighting;
  rows(requireElement<HTMLElement>('#lighting-diagnostics'),[['Luces / activas',`${l.registry.lights} / ${l.registry.active}`],['Sombras asignadas',String(l.shadows.assigned)],['Vistas / texels reservados',`${l.shadows.faces} / ${l.shadows.reservedTexels}`],['Invalidaciones / envíos',`${l.shadows.invalidations} / ${l.shadows.submitted}`],['Targets nativos',String(l.adapter.shadowTargets)],['Sin presupuesto',l.shadows.denied.join(', ')||'—']]);
  const p = report.playground.performance;
  rows(performancePanel, [
    ['FPS observados', metrics ? metrics.fps.toFixed(1) : '—'], ['Intervalo RAF', metrics ? `${metrics.rafMs.toFixed(2)} ms` : '—'],
    ['CPU render', metrics ? `${metrics.renderCpuMs.toFixed(2)} ms` : '—'], ['Tiempo GPU', gameplay?.records.some(r=>r.gpuMs.length)?'Ver benchmark gameplay':'No medido'],
    ['Draw calls', String(p.drawCalls)], ['Triángulos', String(p.triangles)], ['Geometrías / texturas', `${p.geometries} / ${p.textures}`],
  ]);
  latestJson = diagnosticJson(report);
  const activeSelection = document.getSelection();
  if (!activeSelection || activeSelection.isCollapsed || !diagnostics.contains(activeSelection.anchorNode)) diagnostics.textContent = latestJson;
  updateControls();
  lightmass.sync();
  lightmaps.updateControls();
  indirect.updateControls();
  environment.updateControls();
  if(radiance.lightmass.diagnostics().state==='building'||radiance.lightmaps.diagnostics().state==='building'||radiance.indirect.isBuilding)requireElement<HTMLButtonElement>('#lighting-benchmark').disabled=true;
  else if(!lighting.benchmarking)requireElement<HTMLButtonElement>('#lighting-benchmark').disabled=!!gameplayPrior;
  if(gameplayPrior)gameplayButton.disabled=false;
}
function reportError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  setStatus(message, 'failed'); log('Error', message); showDiagnostics();
}
async function execute(action: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true; updateControls();
  try { await action(); } catch (error) { reportError(error); }
  finally { busy = false; showDiagnostics(); }
}
async function start(): Promise<void> {
  setStatus('Inicializando módulo', 'busy');
  await radiance.initialize();
  lighting.initialize();
  await spatial.initialize(f=>setStatus(`Construyendo geometrías · ${Math.round(f*100)} %`,'busy'));
  log('Info','Registro espacial construido mediante Worker');
  setStatus('Módulo listo', 'ready'); log('Info', 'WebGL 2 inicializado. Directa y sombras bajo autoridad de Radiance.');
  showDiagnostics();
}
function select(object: THREE.Object3D): void {
  if(gameplayPrior)return;
  lighting.abortBenchmark('Benchmark interrumpido: selección');
  selected = object;
  if(typeof object.userData.radianceLightId==='string')lighting.selectLight(object.userData.radianceLightId);
  if (outline) { scene.remove(outline); outline.geometry.dispose(); outline.material.dispose(); outline = null; }
  if (object instanceof THREE.Mesh || object === doorPivot) {
    outline = new THREE.BoxHelper(object, 0x86b7e5); scene.add(outline);
  }
  for (const item of objects.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item.dataset.object === object.uuid));
  selection.textContent = `${object.name}\n${object.type}\nPosición: ${object.position.toArray().map(x => x.toFixed(2)).join(', ')}`;
  showDiagnostics();
}
for (const object of scene.children.filter(child => child.name)) {
  const item = document.createElement('li'); const button = document.createElement('button');
  button.type = 'button'; button.dataset.object = object.uuid; button.setAttribute('aria-pressed', 'false');
  const kind = document.createElement('span'); kind.className = 'object-kind'; kind.textContent = object instanceof THREE.Light ? 'L' : 'M';
  button.append(kind, document.createTextNode(object.name)); button.addEventListener('click', () => select(object));
  item.append(button); objects.append(item);
}
doorButton.addEventListener('click', () => {
  lighting.abortBenchmark('Benchmark interrumpido: cambio de puerta');
  doorOpen = !doorOpen; doorButton.textContent = doorOpen ? 'Cerrar puerta' : 'Abrir puerta'; doorButton.setAttribute('aria-pressed', String(doorOpen));
  log('Info', doorOpen ? 'Puerta abierta' : 'Puerta cerrada'); showDiagnostics();
});
spatialMode.addEventListener('change',()=>{lighting.abortBenchmark('Benchmark interrumpido: cambio de visualizador');spatial.setMode(spatialMode.value as SpatialMode);showDiagnostics();});
regionButton.addEventListener('click',()=>{lighting.abortBenchmark('Benchmark interrumpido: consulta espacial');
  const p=selected?selected.getWorldPosition(new THREE.Vector3()):controls.target;
  const mode=spatialMode.value==='chunks'?'chunks':'microchunks';
  spatial.queryRegion([p.x,p.y,p.z],mode==='microchunks');spatialMode.value=mode;spatial.setMode(mode);showDiagnostics();
});
rayButton.addEventListener('click',()=>{lighting.abortBenchmark('Benchmark interrumpido: consulta de rayo');
  const d=camera.getWorldDirection(new THREE.Vector3()),p=camera.position;
  const hit=spatial.trace([p.x,p.y,p.z],[d.x,d.y,d.z]);spatialMode.value='ray';log('Info',hit?`Intersección ${hit.primitiveId} a ${hit.distance.toFixed(3)} m`:'Rayo sin intersección');showDiagnostics();
});
requireElement<HTMLButtonElement>('#frame').addEventListener('click', () => {
  if(gameplayPrior)return;
  camera.position.set(8, 6, 10); controls.target.set(0, 1.5, 0); controls.update(); log('Info', 'Cámara restaurada'); showDiagnostics();
});
workerButton.addEventListener('click', () => void execute(async () => {
  lighting.abortBenchmark('Benchmark interrumpido: Worker');
  setStatus('Procesando diagnóstico Worker', 'busy'); log('Info', 'Worker: transferencia de 4 MiB iniciada');
  const data = new Uint8Array(4 * 1024 * 1024); crypto.getRandomValues(data.subarray(0, 65536));
  const result = await radiance.runWorkerDiagnostic(data.buffer, { chunkBytes: 128 * 1024, onProgress: value => setStatus(`Worker · ${Math.round(value * 100)} %`, 'busy') });
  setStatus(`Worker OK · ${result.bytes.toLocaleString()} bytes`, 'ready'); log('Info', `Worker completado: ${result.bytes} bytes, checksum ${result.checksum}`);
}));
resetButton.addEventListener('click', () => void execute(async () => { log('Info', 'Reinicio del módulo solicitado'); lighting.abortBenchmark('Benchmark interrumpido: reset'); visual.reset(); environment.dispose(); lightmaps.dispose(); indirect.dispose(); await radiance.reset(); await start(); }));
async function copy(value: string, label: string): Promise<void> {
  try { await copyText(value, document, navigator.clipboard); feedback.textContent = `${label} copiado`; }
  catch (error) { feedback.textContent = 'No se pudo copiar; selecciona el texto manualmente.'; reportError(error); }
}
copyButton.addEventListener('click', () => { showDiagnostics(); void copy(latestJson, 'Diagnóstico'); });
exportButton.addEventListener('click', () => {
  try {
    showDiagnostics();
    const blob = new Blob([latestJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = diagnosticFilename(JSON.parse(latestJson).timestamp as string);
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    feedback.textContent = 'Descarga JSON solicitada';
  } catch (error) { reportError(error); }
});
requireElement<HTMLButtonElement>('#copy-log').addEventListener('click', () => void copy(operationLog.text(), 'Registro'));
requireElement<HTMLButtonElement>('#clear-log').addEventListener('click', () => { operationLog.clear(); logPanel.textContent = ''; feedback.textContent = 'Registro limpiado'; showDiagnostics(); });

// Release layered bindings while the renderer still owns the lost generation.
const releaseLostComposition = ():void => {
  visual.contextLost(); environment.contextLost(); indirect.dispose(); lightmaps.contextLost();
  compositionWork.invalidate(); compositionGlobal=null; compositionCursor=-1;
};
canvas.addEventListener('webglcontextlost', releaseLostComposition);

let lastWidth = 0, lastHeight = 0;
function resize(): void {
  const width = canvas.clientWidth; const height = canvas.clientHeight;
  if (width <= 0 || height <= 0 || (width === lastWidth && height === lastHeight)) return;
  lastWidth = width; lastHeight = height;
  renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
}
function render(now: number): void {
  resize();
  const state = radiance.getDiagnostics().state;
  if (state !== lastState) {
    lastState = state; log('Info', `Estado del módulo: ${state}`);
    if (state === 'context-lost') { finishGameplay('contexto perdido');gpuTimer.reset();lighting.abortBenchmark('Benchmark interrumpido: contexto perdido'); metrics = null; frameMeter.reset(); setStatus('Contexto gráfico perdido', 'failed'); }
    else if (state === 'ready' && !busy) {gpuTimer.reset();setStatus('Módulo listo', 'ready');}
    showDiagnostics();
  }
  if (!renderer.getContext().isContextLost()) {
    for(const result of gpuTimer.poll())gameplay?.addGpu(result.label,result.ms);
    if(gameplay&&!gameplayPrior&&gameplayStatus.textContent?.includes('GPU pendiente')&&gpuTimer.diagnostics().pending===0)gameplayStatus.textContent=gameplay.snapshot().status;
    if(gameplayPrior&&(!gameplay?.running||gameplayPrior.signature!==gameplaySignature()))finishGameplay(gameplay?.running?'cambio de configuración o publicación':undefined);
    const begin=performance.now(),priorFull=fullFrames,priorIncremental=incrementalPrimitives,priorShadows=gameplayPrior?radiance.shadows.submittedCount:0,priorRefit=radiance.scene.getRefitMs();
    if(gameplayPrior&&gameplay?.current){const p=gameplay.current,angle=gameplay.step*2*Math.PI/90,amplitude=(1-Math.cos(angle))/2;
      lighting.shadowPreview=p.shadows;envMode.value=p.environment?'on':'off';const doorAngle=p.motion==='door'||p.motion==='multi'?-Math.PI*.52*amplitude:gameplayPrior.door,mobileX=p.motion==='multi'?gameplayPrior.mobile+amplitude*2:gameplayPrior.mobile;
      if(doorPivot.rotation.y!==doorAngle){doorPivot.rotation.y=doorAngle;spatial.syncDoor();}if(mobile.position.x!==mobileX){mobile.position.x=mobileX;spatial.syncMovable(mobile);}
      camera.position.copy(gameplayPrior.camera);if(p.motion==='camera')camera.position.x+=amplitude*2;camera.lookAt(gameplayPrior.target);controls.enabled=false;
    }else{const target=doorOpen?-Math.PI*0.52:0,previous=doorPivot.rotation.y;doorPivot.rotation.y=Math.abs(target-previous)<0.0001?target:previous+(target-previous)*0.08;if(doorPivot.rotation.y!==previous)spatial.syncDoor();controls.enabled=!lighting.benchmarking;if(!lighting.benchmarking)controls.update();}
    outline?.update();const refitEnd=performance.now();
    if(state==='ready'&&spatial.isReady){const generation=radiance.getDiagnostics().generation;if(lighting.benchmarking){const env=environment.adapterDiagnostics(),maps=radiance.lightmaps.diagnostics();lighting.beforeRender(generation,{generation,resolution:[canvas.width,canvas.height],camera:[...camera.position.toArray(),...camera.quaternion.toArray(),...camera.projectionMatrix.elements].map(v=>Math.round(v*1e6)),scene:[radiance.scene.getSpatialRevision(),radiance.scene.getStaticRevision()],configuration:[lighting.measuringLightmaps?'benchmark':lightmaps.modeValue,lighting.measuringIndirect?'benchmark':indirect.modeValue,lighting.measuringEnvironment?'benchmark':environment.modeValue,radiance.reflections.diagnostics().revision,radiance.lights.getSkyRevision(),radiance.lights.getRevision(),radiance.shadows.configurationKey()],publication:[radiance.indirect.publicationCount,maps.published,maps.valid,env.captureBuilds,env.captureImports,env.visibilityBuilds,env.capturesValid,env.visibilityValid]});}else lighting.beforeRender(generation,null);}

    const lightingEnd=performance.now();
    const renderBegin=performance.now();
    if(state==='ready'&&spatial.isReady){const generation=radiance.getDiagnostics().generation;const globalTokens=()=>{const maps=radiance.lightmaps.diagnostics();return [generation,radiance.scene.getStaticRevision(),radiance.lights.getRevision(),radiance.shadows.configurationKey(),radiance.shadows.isEnabled(),camera.layers.mask,renderer.xr.isPresenting,maps.published,maps.valid,radiance.indirect.publicationCount,radiance.indirect.isValid,radiance.reflections.diagnostics().revision,lightmaps.modeValue,indirect.modeValue,environment.modeValue,...environment.revisionTokens()];};compositionWork.run(()=>[radiance.scene.getRevision(),...globalTokens()],()=>{const tokens=globalTokens(),stable=compositionGlobal!==null&&tokens.length===compositionGlobal.length&&tokens.every((v,i)=>Object.is(v,compositionGlobal![i])),delta=compositionCursor>=0?radiance.scene.primitiveChangesSince(compositionCursor):null;
      const local=stable&&delta?.transformsOnly&&delta.ids!==null&&compositionWork.measure('incrementalIndirect',()=>indirect.updateTransforms(delta.ids!,generation,mesh=>environment.hostMaterial(mesh)))&&compositionWork.measure('incrementalEnvironment',()=>environment.updateTransforms(delta.ids!,generation));
      if(local){incrementalFrames++;incrementalPrimitives+=delta!.ids!.length;}else{fullFrames++;compositionWork.measure('detach',()=>environment.detach());compositionWork.measure('lightmaps',()=>lightmaps.sync(generation,()=>lighting.staticDiffusePlan(camera)));compositionWork.measure('indirect',()=>indirect.sync(generation));compositionWork.measure('environment',()=>environment.sync(generation,mesh=>(radiance.lightmaps.hasBakedSky()&&(Array.isArray(mesh.material)?mesh.material.every(m=>!!m.lightMap):!!mesh.material.lightMap)&&['hybrid','indirect'].includes(lightmaps.modeValue))||(radiance.indirect.hasBakedSky()&&indirect.isBound(mesh))));}compositionCursor=radiance.scene.getRevision();compositionGlobal=globalTokens();});if(lighting.measuringEnvironment&&environment.modeValue==='on'&&(!environment.benchmarkReady()||environment.adapterDiagnostics().lastError||environment.adapterDiagnostics().boundMeshes===0||(environment.adapterDiagnostics().registeredCaptures>0&&environment.adapterDiagnostics().selectedCaptureSlots===0)))lighting.abortBenchmark('Benchmark Environment: composición no disponible');if(lighting.measuringIndirect&&indirect.modeValue==='on'&&(indirect.adapterError||indirect.boundMeshes===0))lighting.abortBenchmark('Benchmark ILC: '+(indirect.adapterError??'ningún objeto cubierto por el volumen'));if(lighting.measuringLightmaps&&lightmaps.adapterError)lighting.abortBenchmark('Benchmark Lightmaps: '+lightmaps.adapterError);}
    const compositionEnd=performance.now(),label=gameplay?.label,query=label?gpuTimer.begin(label):false;
    try{lighting.renderStationaryShadows(()=>lightmaps.stationaryShadowCoverage(),()=>visual.render(scene,camera,!!gameplayPrior||lighting.benchmarking));}finally{if(query)gpuTimer.end();}
    const drawEnd=performance.now();
    const renderElapsed=performance.now()-renderBegin;
    const elapsed=performance.now()-begin;
    if(state==='ready'&&spatial.isReady)lighting.afterRender(now,elapsed);
    const sample = frameMeter.sample(now, renderElapsed);
    if(gameplayPrior&&gameplay?.running){if(gameplay.current?.environment&&(!environment.benchmarkReady()||environment.adapterDiagnostics().lastError||!environment.adapterDiagnostics().boundMeshes)){finishGameplay('composición ambiental no disponible');}else{gameplay.sample(now,{refitCpuMs:radiance.scene.getRefitMs()-priorRefit, motionCpuMs:refitEnd-begin,lightingCpuMs:lightingEnd-refitEnd,compositionCpuMs:compositionEnd-renderBegin,renderCpuMs:drawEnd-compositionEnd,shadowSubmissions:radiance.shadows.submittedCount-priorShadows,incrementalPrimitives:incrementalPrimitives-priorIncremental,fullUpdates:fullFrames-priorFull});gameplayStatus.textContent=`${Math.round(gameplay.progress*100)}%`;if(!gameplay.running)finishGameplay(gameplay.snapshot().reason??undefined);}}
    if (sample) { metrics = sample; if(!gameplayPrior)showDiagnostics(); }
  }
  frameId = requestAnimationFrame(render);
}
document.addEventListener('visibilitychange', () => { if(document.hidden){finishGameplay('pestaña oculta');} if(document.hidden)lighting.abortBenchmark('Benchmark interrumpido: pestaña oculta'); frameMeter.reset(); metrics = null; showDiagnostics(); });
window.addEventListener('beforeunload', () => { cancelAnimationFrame(frameId); canvas.removeEventListener('webglcontextlost', releaseLostComposition); gpuTimer.reset(); controls.dispose(); visual.dispose(); environment.dispose(); lightmaps.dispose(); indirect.dispose(); lightmass.dispose(); lighting.dispose(); spatial.dispose(); radiance.dispose(); renderer.dispose(); }, { once: true });
await execute(start);
frameId = requestAnimationFrame(render);
