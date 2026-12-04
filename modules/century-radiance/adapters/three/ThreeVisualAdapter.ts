import * as THREE from 'three';
import type { VisualSettings } from '../../src/index.js';
import { ThreeAmbientOcclusion } from './ThreeAmbientOcclusion.js';
type PBRMesh=THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;

const vertexShader=`varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const thresholdShader=`uniform sampler2D source;uniform float threshold;uniform float exposure;uniform float autoWeight;uniform float logWeight;uniform sampler2D adapted;uniform vec2 texel;varying vec2 vUv;
vec3 bright(vec2 uv){vec3 c=max(texture2D(source,uv).rgb,vec3(0.));float l=max(max(c.r,c.g),c.b)*exposure;if(autoWeight>0.)l*=(logWeight>0.?pow(max(texture2D(adapted,vec2(.5)).r,.00001),autoWeight):mix(1.,texture2D(adapted,vec2(.5)).r,autoWeight));return c*max(0.,1.-threshold/max(l,0.00001));}
void main(){vec2 d=texel*.5;gl_FragColor=vec4((bright(vUv+vec2(d.x,d.y))+bright(vUv+vec2(-d.x,d.y))+bright(vUv+vec2(d.x,-d.y))+bright(vUv-d))*.25,1.);}`;
const blurShader=`uniform sampler2D source;uniform vec2 direction;varying vec2 vUv;
void main(){vec3 c=texture2D(source,vUv).rgb*.4;c+=(texture2D(source,vUv+direction).rgb+texture2D(source,vUv-direction).rgb)*.24;c+=(texture2D(source,vUv+2.*direction).rgb+texture2D(source,vUv-2.*direction).rgb)*.06;gl_FragColor=vec4(c,1.);}`;
const adaptationShader=`uniform sampler2D source;uniform sampler2D previous;uniform float dt;uniform float initialized;uniform float key;uniform float minGain;uniform float maxGain;uniform float speedUp;uniform float speedDown;uniform float logBlend;uniform float initialTarget;uniform float inset;uniform float epsilon;varying vec2 vUv;
void main(){float logSum=0.;for(int y=0;y<16;y++){for(int x=0;x<16;x++){vec3 c=max(texture2D(source,vec2(.5)+((vec2(float(x),float(y))+.5)/16.-vec2(.5))*inset).rgb,vec3(0.));logSum+=log(max(dot(c,vec3(.2126,.7152,.0722)),epsilon));}}float target=clamp(key/exp(logSum/256.),minGain,maxGain);float old=initialized>0.?texture2D(previous,vec2(.5)).r:mix(1.,target,initialTarget);float blend=1.-exp(-dt*(target>old?speedUp:speedDown));float value=logBlend>0.?exp(mix(log(max(old,.00001)),log(target),blend)):mix(old,target,blend);gl_FragColor=vec4(value,0.,0.,1.);}`;
export const visualGradeGLSL=`
vec3 centurySaturateLuma(vec3 c,float amount,float luminance){return mix(vec3(luminance),c,amount);}
vec3 centurySaturate(vec3 c,float amount){return centurySaturateLuma(c,amount,dot(c,vec3(.2126,.7152,.0722)));}
vec3 centuryContrast(vec3 c,float amount,float pivot,bool protectBlack){vec3 adjusted=(c-vec3(pivot))*amount+vec3(pivot);return protectBlack&&amount>1.?mix(c,adjusted,smoothstep(vec3(0.),vec3(.25),c)):adjusted;}
`;
export function visualToneMapping(mode:string):THREE.ToneMapping {
  switch(mode){case 'clasico':return THREE.NoToneMapping;case 'aces':return THREE.ACESFilmicToneMapping;case 'agx':return THREE.AgXToneMapping;case 'neutral':return THREE.NeutralToneMapping;case 'lineal':return THREE.LinearToneMapping;default:throw new RangeError('Unsupported tone mapping');}
}
export const visualDisplayGradeGLSL=visualGradeGLSL+`
    vec3 centuryHueRotate(vec3 c, float a) { // rotación de tono en YIQ
      const mat3 toY = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
      const mat3 toR = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
      vec3 y = toY * c; float h = atan(y.z, y.y) + a, ch = length(y.yz);
      return toR * vec3(y.x, ch * cos(h), ch * sin(h));
    }
vec3 centuryGradeDisplay(vec3 col,vec3 lift,vec3 gamma,vec3 gain,vec3 offset,float temperature,float tintGreen,float hue,vec3 shadowTint,vec3 highlightTint,float tintWeight,float saturation,float vibrance,float contrast,out float l){
      // ruedas: offset (todo), lift (sombras), gamma (medios), gain (luces)
      col += offset * 0.1;
      col += lift * 0.25 * (1.0 - clamp(col, 0.0, 1.0));
      col = pow(max(col, 0.0), 1.0 / max(1.0 + gamma * 0.5, vec3(0.05)));
      col *= max(1.0 + gain * 0.5, vec3(0.0));
      // balance de blancos: temperatura (azul ↔ ámbar) y tinte (verde ↔ magenta)
      col *= vec3(1.0 + 0.2 * temperature + 0.08 * tintGreen, 1.0 - 0.15 * tintGreen, 1.0 - 0.2 * temperature + 0.08 * tintGreen);
      if (abs(hue) > 1e-4) col = max(centuryHueRotate(col, hue), 0.0);
      l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 tint = mix(shadowTint, highlightTint, smoothstep(0.12, 0.8, l));
      tint /= max(dot(tint, vec3(0.3333)), 1e-3);
      col = mix(col, col * tint, tintWeight);
      col = centurySaturateLuma(col, saturation, l);
      if (abs(vibrance) > 1e-4) { float mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b)); col = mix(vec3(l), col, 1.0 + vibrance * (1.0 - clamp(mx - mn, 0.0, 1.0))); }
      // contraste sobre el gris medio SIN recortar los negros: (c − 0,5)·k + 0,5 resta (k−1)/2 a todo, y con k > 1 los tonos por debajo de ~9/255
      // (un cielo nocturno, el suelo de noche) se iban a 0. Con k > 1 el efecto entra gradualmente desde el negro; con k < 1 es el de siempre.
      col = centuryContrast(col, contrast, .5, true);
      return col;
}
`;
const outputShader=visualGradeGLSL+`uniform sampler2D source;uniform sampler2D bloom;uniform float strength;uniform float saturation;uniform float contrast;uniform float autoWeight;uniform float logWeight;uniform sampler2D adapted;varying vec2 vUv;
void main(){vec3 c=texture2D(source,vUv).rgb;if(strength>0.)c+=texture2D(bloom,vUv).rgb*strength;c=max(centurySaturate(c,saturation),vec3(0.));c=max(centuryContrast(c,contrast,.18,false),vec3(0.));if(autoWeight>0.)c*=(logWeight>0.?pow(max(texture2D(adapted,vec2(.5)).r,.00001),autoWeight):mix(1.,texture2D(adapted,vec2(.5)).r,autoWeight));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const linearOutputShader=outputShader.replace('gl_FragColor=vec4(c,1.);','gl_FragColor=vec4(c,texture2D(source,vUv).a);').replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','');
const maxPixels=2097152;
/** Parámetros editoriales explícitos; el compositor conserva el tone mapping de salida y los efectos independientes. */
export interface BorrowedVisualControls {key:number;minEv:number;maxEv:number;speedUp:number;speedDown:number;bloomRadius:number;}

function target(width:number,height:number,depthBuffer:boolean):THREE.WebGLRenderTarget{
  return new THREE.WebGLRenderTarget(width,height,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer,stencilBuffer:false});
}
function material(fragmentShader:string,uniforms:Record<string,THREE.IUniform>,toneMapped=false):THREE.ShaderMaterial{
  return new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,toneMapped,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
}
interface PassResources {scene:THREE.Scene;camera:THREE.Camera;mesh:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>;threshold:THREE.ShaderMaterial;blur:THREE.ShaderMaterial;adaptation:THREE.ShaderMaterial;output:THREE.ShaderMaterial;linearOutput:THREE.ShaderMaterial}
/** Presentation only. The caller owns the scene, camera, renderer and context. */
export class ThreeVisualAdapter {
  private color:THREE.WebGLRenderTarget|null=null;
  private readonly ao:ThreeAmbientOcclusion;
  private requestedSamples:0|2|4=4;
  private supportedSamples:number[]|null=null;
  private activeSamples=0;
  private a:THREE.WebGLRenderTarget|null=null;
  private b:THREE.WebGLRenderTarget|null=null;
  private resources:PassResources|null=null;
  private exposureA:THREE.WebGLRenderTarget|null=null;
  private exposureB:THREE.WebGLRenderTarget|null=null;
  private exposureReady=false;
  private lastExposureTime:number|null=null;
  private checked=new WeakSet<THREE.WebGLRenderTarget>();
  private size=new THREE.Vector2();
  private viewport=new THREE.Vector4();
  private scissor=new THREE.Vector4();
  private disposed=false;
  private passes=0;
  private allocations=0;
  private releases=0;
  constructor(private readonly renderer:THREE.WebGLRenderer){this.ao=new ThreeAmbientOcclusion(renderer);}
  setAntialiasSamples(samples:0|2|4):void{if(samples!==0&&samples!==2&&samples!==4)throw new RangeError('MSAA: expected 0, 2 or 4 samples');this.requestedSamples=samples;}
  private chooseSamples():number{
    if(this.requestedSamples===0)return 0;
    if(!this.supportedSamples){const gl=this.renderer.getContext() as WebGL2RenderingContext;const color=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES) as Int32Array);const depth=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES) as Int32Array);this.supportedSamples=color.filter(n=>n>1&&depth.includes(n)).sort((a,b)=>b-a);}
    return this.supportedSamples.find(n=>n<=this.requestedSamples)??0;
  }
  private ensureResources():PassResources{
    if(!this.resources){
      const threshold=material(thresholdShader,{source:{value:null},threshold:{value:1},exposure:{value:1},autoWeight:{value:0},logWeight:{value:0},adapted:{value:null},texel:{value:new THREE.Vector2()}});
      const blur=material(blurShader,{source:{value:null},direction:{value:new THREE.Vector2()}});
      const adaptation=material(adaptationShader,{source:{value:null},previous:{value:null},dt:{value:0},initialized:{value:0},key:{value:.18},minGain:{value:.25},maxGain:{value:4},speedUp:{value:2},speedDown:{value:2},logBlend:{value:0},initialTarget:{value:0},inset:{value:1},epsilon:{value:.001}});
      const output=material(outputShader,{source:{value:null},bloom:{value:null},strength:{value:0},saturation:{value:1},contrast:{value:1},autoWeight:{value:0},logWeight:{value:0},adapted:{value:null}},true);
      const linearOutput=material(linearOutputShader,THREE.UniformsUtils.clone(output.uniforms));
      const scene=new THREE.Scene(),camera=new THREE.Camera(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),output);mesh.frustumCulled=false;scene.add(mesh);this.resources={scene,camera,mesh,threshold,blur,adaptation,output,linearOutput};
    }
    return this.resources;
  }
  private releaseTargets():void{for(const t of [this.color,this.a,this.b])if(t){t.dispose();this.releases++;}this.color=this.a=this.b=null;this.activeSamples=0;}
  private releaseBloom():void{for(const t of [this.a,this.b])if(t){t.dispose();this.releases++;}this.a=this.b=null;}
  private releaseExposure():void{for(const t of [this.exposureA,this.exposureB])if(t){t.dispose();this.releases++;}this.exposureA=this.exposureB=null;this.exposureReady=false;this.lastExposureTime=null;}
  private release():void{this.releaseTargets();this.releaseExposure();const r=this.resources;if(r){r.mesh.geometry.dispose();r.threshold.dispose();r.blur.dispose();r.adaptation.dispose();r.output.dispose();r.linearOutput.dispose();this.resources=null;}}
  reset():void{this.release();this.ao.reset();this.passes=0;}
  contextLost():void{this.reset();this.supportedSamples=null;}
  dispose():void{if(!this.disposed){this.reset();this.disposed=true;}}
  private bindTarget(to:THREE.WebGLRenderTarget|null):void{this.renderer.setRenderTarget(to);if(to&&!this.checked.has(to)){const gl=this.renderer.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Visual framebuffer incomplete');this.checked.add(to);}}
  private pass(r:PassResources,m:THREE.ShaderMaterial,to:THREE.WebGLRenderTarget|null):void{r.mesh.material=m;this.bindTarget(to);this.renderer.render(r.scene,r.camera);this.passes++;}
  private ensurePostTargets(w:number,h:number,settings:VisualSettings):void {
    const bw=Math.max(1,Math.ceil(w/4)),bh=Math.max(1,Math.ceil(h/4));
    if(this.a&&(this.a.width!==bw||this.a.height!==bh))this.releaseBloom();
    if(settings.bloomStrength>0&&!this.a){this.a=target(bw,bh,false);this.b=target(bw,bh,false);this.allocations+=2;}else if(settings.bloomStrength===0&&this.a)this.releaseBloom();
    if(settings.autoExposure>0&&!this.exposureA){this.exposureA=target(1,1,false);this.exposureB=target(1,1,false);this.allocations+=2;}else if(settings.autoExposure===0&&this.exposureA)this.releaseExposure();
  }
  private compose(r:PassResources,source:THREE.WebGLRenderTarget,settings:VisualSettings,deltaSeconds?:number,controls?:BorrowedVisualControls):void {
    if(this.exposureA&&this.exposureB){
      const now=performance.now(),elapsed=deltaSeconds??(this.lastExposureTime===null?1/60:(now-this.lastExposureTime)/1000);this.lastExposureTime=now;
      const dt=Number.isFinite(elapsed)?Math.max(0,Math.min(controls ? .25 : .1,elapsed)):0;
      const u=r.adaptation.uniforms;u.source!.value=source.texture;u.previous!.value=this.exposureReady?this.exposureA.texture:source.texture;u.initialized!.value=this.exposureReady?1:0;u.dt!.value=dt;
      u.key!.value=controls?.key??.18;u.minGain!.value=controls?2**controls.minEv:.25;u.maxGain!.value=controls?2**controls.maxEv:4;
      u.speedUp!.value=controls?.speedUp??settings.adaptationSpeed;u.speedDown!.value=controls?.speedDown??settings.adaptationSpeed;u.logBlend!.value=controls?1:0;u.initialTarget!.value=controls?1:0;u.inset!.value=controls ? .9 : 1;u.epsilon!.value=controls ? .0001 : .001;
      this.pass(r,r.adaptation,this.exposureB);[this.exposureA,this.exposureB]=[this.exposureB,this.exposureA];this.exposureReady=true;
    }
    if(this.a&&this.b){
      const t=r.threshold.uniforms,b=r.blur.uniforms;t.source!.value=source.texture;t.threshold!.value=settings.bloomThreshold;t.exposure!.value=settings.exposure;t.autoWeight!.value=settings.autoExposure;t.logWeight!.value=controls?1:0;t.adapted!.value=this.exposureA?.texture??source.texture;t.texel!.value.set(1/source.width,1/source.height);
      this.pass(r,r.threshold,this.a);const spread=controls ? .5+controls.bloomRadius : 1;
      b.source!.value=this.a.texture;b.direction!.value.set(spread/this.a.width,0);this.pass(r,r.blur,this.b);b.source!.value=this.b.texture;b.direction!.value.set(0,spread/this.a.height);this.pass(r,r.blur,this.a);
    }
  }
  private output(r:PassResources,material:THREE.ShaderMaterial,source:THREE.WebGLRenderTarget,destination:THREE.WebGLRenderTarget|null,settings:VisualSettings,logWeight=false):void {
    const o=material.uniforms;o.source!.value=source.texture;o.bloom!.value=this.a?.texture??source.texture;o.strength!.value=settings.bloomStrength;o.saturation!.value=settings.saturation;o.contrast!.value=settings.contrast;o.autoWeight!.value=settings.autoExposure;o.logWeight!.value=logWeight?1:0;o.adapted!.value=this.exposureA?.texture??source.texture;this.pass(r,material,destination);
  }
  resetExposure():void{this.exposureReady=false;this.lastExposureTime=null;}
  /** Consume HDR lineal prestado, sin volver a rasterizar la escena ni adquirir sus targets. */
  composeHDR(source:THREE.WebGLRenderTarget,destination:THREE.WebGLRenderTarget,settings:VisualSettings,controls:BorrowedVisualControls,deltaSeconds?:number):void {
    if(this.disposed)throw new Error('Visual adapter disposed');
    const renderer=this.renderer,w=source.width,h=source.height;
    if(source===destination||source.texture===destination.texture||w!==destination.width||h!==destination.height)throw new Error('Visual composition requires distinct equally sized targets');
    if(!renderer.extensions.has('EXT_color_buffer_float')||Math.ceil(w/4)*Math.ceil(h/4)>maxPixels||w<1||h<1||w>renderer.capabilities.maxTextureSize||h>renderer.capabilities.maxTextureSize)throw new Error('Visual HDR target unsupported or outside pixel budget');
    if(!Object.values(settings).every(Number.isFinite)||settings.bloomStrength<0||settings.bloomStrength>3||settings.bloomThreshold<0||settings.autoExposure<0||settings.autoExposure>1||settings.exposure<=0)throw new Error('Invalid borrowed visual settings');
    if(!Object.values(controls).every(Number.isFinite)||controls.key<=0||controls.minEv< -8||controls.maxEv>8||controls.minEv>controls.maxEv||controls.speedUp<=0||controls.speedDown<=0||controls.bloomRadius<0)throw new Error('Invalid borrowed visual controls');
    const previous=renderer.getRenderTarget(),scissorTest=renderer.getScissorTest();
    const tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,auto=renderer.autoClear,shadowAuto=renderer.shadowMap.autoUpdate,shadowNeeds=renderer.shadowMap.needsUpdate,infoAuto=renderer.info.autoReset;
    this.passes=0;
    try{
      const r=this.ensureResources();this.ensurePostTargets(w,h,settings);
      renderer.setScissorTest(false);renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;renderer.info.autoReset=false;
      this.compose(r,source,settings,deltaSeconds,controls);this.output(r,r.linearOutput,source,destination,settings,true);
    }finally{renderer.setScissorTest(scissorTest);renderer.setRenderTarget(previous);renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowNeeds;renderer.info.autoReset=infoAuto;}
  }
  renderBorrowedAO(scene:THREE.Scene,camera:THREE.Camera,w:number,h:number,strength:number,radius:number,baked:(mesh:PBRMesh)=>boolean,draw:()=>void,scale=1):void{
    if(this.disposed)throw new Error('Visual adapter disposed');
    if(strength<=0){this.ao.reset();draw();return;}
    if(!Number.isFinite(strength)||strength>1||!Number.isFinite(radius)||radius<.05||radius>5||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>maxPixels)throw new Error('Invalid borrowed AO settings');
    this.ao.render(scene,camera,w,h,strength,radius,baked,draw,scale);
  }
  render(scene:THREE.Scene,camera:THREE.Camera,settings:VisualSettings,deltaSeconds?:number,baked:(mesh:PBRMesh)=>boolean=()=>false):void{
    if(this.disposed)throw new Error('Visual adapter disposed');
    const renderer=this.renderer;this.passes=0;
    const post=settings.autoExposure>0||settings.bloomStrength>0||settings.saturation!==1||settings.contrast!==1;
    const aoOn=settings.aoStrength>0;if(!aoOn){const ao=this.ao.diagnostics();if(ao.targets||ao.protectedReceivers||ao.unsupported||ao.receivers||ao.occluders)this.ao.reset();}
    if(!post&&!aoOn){if(this.color||this.resources)this.release();const exposure=renderer.toneMappingExposure;try{renderer.toneMappingExposure=settings.exposure;renderer.render(scene,camera);}finally{renderer.toneMappingExposure=exposure;}return;}
    renderer.getDrawingBufferSize(this.size);const w=this.size.x,h=this.size.y;
    if(renderer.getRenderTarget()!==null||renderer.xr.isPresenting||renderer.getScissorTest())throw new Error('Visual composition requires a full screen non-XR view');
    if((post&&!renderer.extensions.has('EXT_color_buffer_float'))||w*h>maxPixels||w<1||h<1||w>renderer.capabilities.maxTextureSize||h>renderer.capabilities.maxTextureSize)throw new Error('Visual HDR target unsupported or outside pixel budget');
    renderer.getViewport(this.viewport);renderer.getScissor(this.scissor);
    const pixelRatio=renderer.getPixelRatio();if(this.viewport.x!==0||this.viewport.y!==0||Math.floor(this.viewport.z*pixelRatio)!==w||Math.floor(this.viewport.w*pixelRatio)!==h)throw new Error('Visual composition requires the full drawing buffer');
    const r=post?this.ensureResources():null;const samples=post?this.chooseSamples():0;
    if(post&&(!this.color||this.color.width!==w||this.color.height!==h||this.activeSamples!==samples)){this.releaseTargets();this.releaseExposure();this.color=target(w,h,true);this.color.samples=samples;this.activeSamples=samples;this.allocations++;}
    if(!post&&this.color)this.release();
    if(post)this.ensurePostTargets(w,h,settings);
    const tone=renderer.toneMapping,exposure=renderer.toneMappingExposure,auto=renderer.autoClear,clearColor=renderer.autoClearColor,clearDepth=renderer.autoClearDepth,shadowAuto=renderer.shadowMap.autoUpdate,infoAuto=renderer.info.autoReset;let shadowNeeds=renderer.shadowMap.needsUpdate;
    try{
      if(infoAuto)renderer.info.reset();renderer.info.autoReset=false;renderer.autoClear=true;renderer.autoClearColor=true;renderer.autoClearDepth=true;renderer.toneMapping=post?THREE.NoToneMapping:tone;renderer.toneMappingExposure=settings.exposure;
      const draw=()=>{this.bindTarget(post?this.color:null);renderer.render(scene,camera);};
      if(aoOn){if(this.ao.render(scene,camera,w,h,settings.aoStrength,settings.aoRadius,baked,draw))this.passes++;}else draw();
      shadowNeeds=renderer.shadowMap.needsUpdate;if(!r||!this.color)return;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
      this.compose(r,this.color,settings,deltaSeconds);
      renderer.toneMapping=tone;renderer.toneMappingExposure=settings.exposure;
      this.output(r,r.output,this.color,null,settings);

    }finally{renderer.setRenderTarget(null);renderer.setViewport(this.viewport);renderer.setScissor(this.scissor);renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;renderer.autoClear=auto;renderer.autoClearColor=clearColor;renderer.autoClearDepth=clearDepth;renderer.info.autoReset=infoAuto;renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowNeeds;}
  }
  diagnostics(){const c=this.color,a=this.a,b=this.b,ao=this.ao.diagnostics();return {passes:this.passes,allocations:this.allocations+ao.allocations,releases:this.releases+ao.releases,targets:Number(!!c)+Number(!!a)+Number(!!b)+Number(!!this.exposureA)+Number(!!this.exposureB)+ao.targets,autoExposureResident:this.exposureReady,msaaRequested:this.requestedSamples,msaaSamples:this.activeSamples,msaaSupported:this.supportedSamples?.slice()??null,antialiasMode:c?(this.activeSamples?'MSAA HDR':this.requestedSamples?'MSAA unavailable at requested budget':'off'):(this.renderer.getContext().getContextAttributes()?.antialias?'native MSAA':'native without MSAA'),ao,estimatedBytes:(c?c.width*c.height*12*(1+this.activeSamples):0)+(a?a.width*a.height*8:0)+(b?b.width*b.height*8:0)+(this.exposureA?8:0)+(this.exposureB?8:0)+ao.estimatedBytes,maxPixels};}
}
