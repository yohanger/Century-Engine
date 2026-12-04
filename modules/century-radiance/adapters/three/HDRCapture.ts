import { nativeShadowFilter } from './ThreeLightingAdapter.js';
import * as THREE from 'three';
import { cubeDirection, validateCube, type HDRCube, type Vec3, type CaptureEvent } from '../../src/index.js';
import { decodeHDRFace } from '../../src/environment/HDRReadback.js';

export type HDRCaptureEvent=CaptureEvent;
export const packVertex=`in vec3 position; void main(){gl_Position=vec4(position.xy,0.0,1.0);}`;
export const packFragment=`precision highp float; precision highp int;
uniform highp sampler2D radiance; out vec4 packedColor;
void main(){
  ivec2 pixel=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(radiance,ivec2(pixel.x/2,pixel.y),0).rgb;
  uint rg=packHalf2x16(c.rg);uint b=packHalf2x16(vec2(c.b,0.0));
  uvec4 bytes=(pixel.x%2==0)?uvec4(rg&255u,(rg>>8)&255u,(rg>>16)&255u,(rg>>24)&255u):uvec4(b&255u,(b>>8)&255u,90u,165u);
  packedColor=vec4(bytes)/255.0;
}`;

/** Render each face into a linear half-float target, then read its exact binary16 bytes through RGBA8. */
export function captureHDR(renderer:THREE.WebGLRenderer,scene:THREE.Scene,center:Vec3,near:number,far:number,size:number,report:(event:HDRCaptureEvent)=>void,traceDraws=false):HDRCube{
  const gl=renderer.getContext() as WebGL2RenderingContext;
  const check=(stage:string,face:number|null,framebuffer=false)=>{
    const framebufferStatus=framebuffer?gl.checkFramebufferStatus(gl.FRAMEBUFFER):undefined,errors:number[]=[];
    for(let i=0;i<16;i++){const error=gl.getError();if(error===gl.NO_ERROR)break;errors.push(error);}
    const event:HDRCaptureEvent={stage,face,errors,...(framebufferStatus===undefined?{}:{framebufferStatus})};report(event);
    if(gl.isContextLost()||errors.length||(framebufferStatus!==undefined&&framebufferStatus!==gl.FRAMEBUFFER_COMPLETE))throw new Error(`HDR capture ${stage} face=${face??'n/a'} GL=${errors.map(n=>'0x'+n.toString(16)).join(',')||'none'} framebuffer=${framebufferStatus??'n/a'}`);
  };
  check('preflight',null);
  if(!gl.getExtension('EXT_color_buffer_float'))throw new Error('HDR capture requires EXT_color_buffer_float');
  const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),xr=renderer.xr.enabled,auto=renderer.autoClear,tone=renderer.toneMapping;
  const previousDither=gl.isEnabled(gl.DITHER),previousShadowEnabled=renderer.shadowMap.enabled,previousShadowAuto=renderer.shadowMap.autoUpdate,previousShadowNeeds=renderer.shadowMap.needsUpdate,previousFilter=renderer.shadowMap.type;
  const hdr=new THREE.WebGLRenderTarget(size,size,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});hdr.texture.colorSpace=THREE.LinearSRGBColorSpace;
  const packed=new THREE.WebGLRenderTarget(size*2,size,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false});packed.texture.colorSpace=THREE.NoColorSpace;
  const geometry=new THREE.PlaneGeometry(2,2),material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:packVertex,fragmentShader:packFragment,uniforms:{radiance:{value:hdr.texture}},depthTest:false,depthWrite:false,blending:THREE.NoBlending,toneMapped:false});
  const quad=new THREE.Mesh(geometry,material);quad.frustumCulled=false;const pass=new THREE.Scene();pass.add(quad);const passCamera=new THREE.Camera(),camera=new THREE.PerspectiveCamera(90,1,near,far),rgb:number[]=[];
  const hooks:{mesh:THREE.Mesh;before:THREE.Mesh['onBeforeRender'];after:THREE.Mesh['onAfterRender']}[]=[];let activeFace=0,drawError:string|null=null;
  const trace=(stage:string,object:string)=>{const errors:number[]=[];for(let i=0;i<16;i++){const e=gl.getError();if(e===gl.NO_ERROR)break;errors.push(e);}if(errors.length){report({stage,face:activeFace,errors,object});drawError??=`HDR capture ${stage} face=${activeFace} object=${object} GL=${errors.map(n=>'0x'+n.toString(16)).join(',')}`;}};
  try{
    if(traceDraws)scene.traverse(object=>{if(!(object instanceof THREE.Mesh))return;const mesh=object,before=mesh.onBeforeRender,after=mesh.onAfterRender,label=mesh.name||mesh.uuid;hooks.push({mesh,before,after});mesh.onBeforeRender=function(...args){trace('hdr-before-draw',label);before.apply(this,args);};mesh.onAfterRender=function(...args){after.apply(this,args);trace('hdr-after-draw',label);};});
    let hasShadows=false;scene.traverseVisible(object=>{if((object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight)&&object.castShadow){hasShadows=true;object.shadow.needsUpdate=true;}});renderer.shadowMap.type=nativeShadowFilter;renderer.shadowMap.enabled=hasShadows;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=hasShadows;
    renderer.xr.enabled=false;renderer.autoClear=true;renderer.toneMapping=THREE.NoToneMapping;gl.disable(gl.DITHER);
    camera.position.set(...center);
    for(let f=0;f<6;f++){
      activeFace=f;drawError=null;
      const d=cubeDirection(f,0,0),up=cubeDirection(f,0,-1);camera.up.set(up[0]-d[0]*Math.SQRT1_2,up[1]-d[1]*Math.SQRT1_2,up[2]-d[2]*Math.SQRT1_2).normalize();camera.lookAt(center[0]+d[0],center[1]+d[1],center[2]+d[2]);camera.updateMatrixWorld(true);
      renderer.setRenderTarget(hdr);check('hdr-framebuffer',f,true);renderer.render(scene,camera);check('hdr-render',f);if(drawError)throw new Error(drawError);
      renderer.setRenderTarget(packed);check('packed-framebuffer',f,true);renderer.render(pass,passCamera);check('pack',f);
      const bytes=new Uint8Array(size*size*8).fill(255);renderer.readRenderTargetPixels(packed,0,0,size*2,size,bytes);check('rgba8-readback',f);
      try{rgb.push(...decodeHDRFace(bytes,size));}catch(error){throw new Error(`HDR capture decode face=${f}: ${error instanceof Error?error.message:String(error)}`);}
    }
    return validateCube({size,rgb});
  }finally{
    for(const {mesh,before,after} of hooks){mesh.onBeforeRender=before;mesh.onAfterRender=after;}
    renderer.setRenderTarget(target,face,mip);renderer.xr.enabled=xr;renderer.autoClear=auto;renderer.toneMapping=tone;renderer.shadowMap.enabled=previousShadowEnabled;renderer.shadowMap.autoUpdate=previousShadowAuto;renderer.shadowMap.needsUpdate=previousShadowNeeds;renderer.shadowMap.type=previousFilter;if(previousDither)gl.enable(gl.DITHER);else gl.disable(gl.DITHER);geometry.dispose();material.dispose();hdr.dispose();packed.dispose();
  }
}
