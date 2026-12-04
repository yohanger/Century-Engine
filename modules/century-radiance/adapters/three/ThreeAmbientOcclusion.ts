import * as THREE from 'three';

const anchor='#include <aomap_fragment>';
const shader=`uniform highp sampler2D centuryAODepth;
uniform mat4 centuryAOInvProjection;
uniform vec2 centuryAOViewport;
uniform vec2 centuryAOProjectionScale;
uniform float centuryAOPerspective;
uniform float centuryAORadius;
uniform float centuryAOStrength;
vec3 centuryAOPosition(vec2 uv,float depth){
  vec4 p=centuryAOInvProjection*vec4(uv*2.0-1.0,depth*2.0-1.0,1.0);
  return p.xyz/p.w;
}
float centuryAO(vec3 p,vec3 n){
  vec2 uv=gl_FragCoord.xy/centuryAOViewport;
  vec2 extent=centuryAOProjectionScale*centuryAORadius*.5/mix(1.0,max(-p.z,.01),centuryAOPerspective);
  ivec2 size=textureSize(centuryAODepth,0);
  float sum=0.0;
  for(int i=0;i<12;i++){
    float angle=float(i%6)*1.0471975512+float(i/6)*.5235987756;
    float ring=i<6?.5:1.0;
    vec2 q=uv+vec2(cos(angle),sin(angle))*extent*ring;
    if(any(lessThan(q,vec2(0.0)))||any(greaterThanEqual(q,vec2(1.0))))continue;
    ivec2 texel=ivec2(q*vec2(size));
    float d=texelFetch(centuryAODepth,texel,0).r;
    if(d>=.999999)continue;
    vec3 delta=centuryAOPosition((vec2(texel)+.5)/vec2(size),d)-p;
    float distance=length(delta);
    if(distance<.0001||distance>=centuryAORadius)continue;
    float height=dot(n,delta)-max(.005,centuryAORadius*.025);
    sum+=max(0.0,height/distance)*(1.0-distance/centuryAORadius);
  }
  return 1.0-centuryAOStrength*clamp(sum/3.0,0.0,1.0);
}
`;
export function patchScreenAO(fragment:string):string{
  if(fragment.split(anchor).length!==2||!fragment.includes('#include <lights_fragment_end>'))throw new Error('Unsupported ambient occlusion shader contract');
  return shader+fragment.replace(anchor,`${anchor}\nreflectedLight.indirectDiffuse *= centuryAO(-vViewPosition,normalize(geometryNormal));`);
}
type MaterialObject=THREE.Object3D&{material:THREE.Material|THREE.Material[]};
type PBRMesh=THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>;
type Overlay={material:THREE.MeshStandardMaterial;version:number;key:string;compile:THREE.Material['onBeforeCompile'];render:THREE.Material['onBeforeRender']};
const isPBR=(m:THREE.Material):m is THREE.MeshStandardMaterial=>m.type==='MeshStandardMaterial'||m.type==='MeshPhysicalMaterial';
function opaque(m:THREE.Material):boolean{
  const surface=m as THREE.MeshStandardMaterial;
  return m.visible&&!m.transparent&&m.opacity===1&&m.depthWrite&&m.depthTest&&m.depthFunc===THREE.LessEqualDepth&&!m.stencilWrite&&!surface.wireframe&&!(m as THREE.MeshPhysicalMaterial).transmission;
}
function simpleDepth(m:THREE.Material):boolean{
  const surface=m as THREE.MeshStandardMaterial;
  return m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile&&!m.alphaTest&&!m.alphaHash&&!m.alphaToCoverage&&!surface.displacementMap&&!m.polygonOffset&&!(m.clippingPlanes?.length);
}
/** Owns a depth prepass and presentation-only PBR variants. Host bindings are never replaced outside the presentation draw. */
export class ThreeAmbientOcclusion {
  private target:THREE.WebGLRenderTarget|null=null;
  private checked=false;
  private depths=new Map<THREE.Side,THREE.MeshDepthMaterial>();
  private hidden:THREE.MeshBasicMaterial|null=null;
  private overlays=new Map<THREE.MeshStandardMaterial,Overlay>();
  private uniforms={centuryAODepth:{value:null as THREE.DepthTexture|null},centuryAOInvProjection:{value:new THREE.Matrix4()},centuryAOViewport:{value:new THREE.Vector2()},centuryAOProjectionScale:{value:new THREE.Vector2()},centuryAOPerspective:{value:1},centuryAORadius:{value:.75},centuryAOStrength:{value:0}};
  private allocations=0;private releases=0;private receivers=0;private protectedReceivers=0;private unsupported=0;private occluders=0;
  constructor(private readonly renderer:THREE.WebGLRenderer){}
  private ensureTarget(w:number,h:number):THREE.WebGLRenderTarget{
    w=Math.max(1,Math.ceil(w/2));h=Math.max(1,Math.ceil(h/2));
    if(this.target&&(this.target.width!==w||this.target.height!==h))this.releaseTarget();
    if(!this.target){const depth=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);depth.minFilter=depth.magFilter=THREE.NearestFilter;this.target=new THREE.WebGLRenderTarget(w,h,{depthTexture:depth,depthBuffer:true,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.checked=false;this.allocations++;}
    return this.target;
  }
  private releaseTarget():void{if(this.target){this.target.dispose();this.target=null;this.checked=false;this.releases++;}this.uniforms.centuryAODepth.value=null;}
  private depth(side:THREE.Side):THREE.MeshDepthMaterial{let material=this.depths.get(side);if(!material){material=new THREE.MeshDepthMaterial({side,colorWrite:false,depthWrite:true,depthTest:true});this.depths.set(side,material);}return material;}
  private overlay(host:THREE.MeshStandardMaterial):THREE.MeshStandardMaterial{
    const key=host.customProgramCacheKey();let binding=this.overlays.get(host);
    if(binding&&(binding.version!==host.version||binding.key!==key||binding.compile!==host.onBeforeCompile||binding.render!==host.onBeforeRender)){binding.material.dispose();this.overlays.delete(host);binding=undefined;}
    if(!binding){const material=host.clone();const compile=host.onBeforeCompile;material.customProgramCacheKey=()=>key+'|century-screen-ao';material.onBeforeCompile=(program,renderer)=>{compile.call(material,program,renderer);Object.assign(program.uniforms,this.uniforms);program.fragmentShader=patchScreenAO(program.fragmentShader);};material.onBeforeRender=host.onBeforeRender;binding={material,version:host.version,key,compile,render:host.onBeforeRender};this.overlays.set(host,binding);}
    else binding.material.copy(host);
    binding.material.defines={...host.defines};
    return binding.material;
  }
  render(scene:THREE.Scene,camera:THREE.Camera,w:number,h:number,strength:number,radius:number,baked:(mesh:PBRMesh)=>boolean,draw:()=>void,scale=1):boolean{
    const renderer=this.renderer;
    if(scene.overrideMaterial||renderer.capabilities.logarithmicDepthBuffer||(renderer.capabilities as {reversedDepthBuffer?:boolean}).reversedDepthBuffer)throw new Error('Screen AO requires standard camera depth and no override material');
    if(!(camera instanceof THREE.PerspectiveCamera||camera instanceof THREE.OrthographicCamera))throw new Error('Screen AO requires a perspective or orthographic camera');
    if(!Number.isFinite(scale)||scale<=0||scale>1)throw new Error('Invalid AO resolution scale');
    const all:{object:MaterialObject;host:THREE.Material|THREE.Material[];depth:THREE.Material[];eligible:boolean[]}[]=[];
    const recipients:{object:MaterialObject;host:THREE.Material|THREE.Material[];eligible:boolean[]}[]=[];
    this.receivers=this.protectedReceivers=this.unsupported=this.occluders=0;
    const hidden=this.hidden??(this.hidden=new THREE.MeshBasicMaterial({visible:false}));
    const excludedBranches:THREE.Object3D[]=[];
    const excludedDraws:THREE.Object3D[]=[];
    const editorial=new Set<THREE.Object3D>();
    const visit=(o:THREE.Object3D):void=>{
      if(!o.visible)return;
      if(o.userData.helper||o.userData.editorOnly||o.userData.lfExcludeFromAO||o.userData.pickProxy||editorial.has(o)||(o as THREE.Object3D & {isLensflare?:boolean}).isLensflare){excludedBranches.push(o);return;}
      // El prepass sólo escribe profundidad. Si registra luces con shadowMap
      // desactivado, Three puede reutilizar ese estado al dibujar el pase HDR.
      if(o instanceof THREE.Light)excludedDraws.push(o);
      if(o.userData.editorOnlyVisual instanceof THREE.Object3D)editorial.add(o.userData.editorOnlyVisual);
      if(Array.isArray(o.userData.editorGizmos))for(const part of o.userData.editorGizmos)if(part instanceof THREE.Object3D)editorial.add(part);
      if('material' in o){
        const object=o as MaterialObject,host=object.material;
        if(host){
          const materials=Array.isArray(host)?host:[host];
          const eligible=materials.map(m=>o instanceof THREE.Mesh&&opaque(m)&&(isPBR(m)||m.type==='MeshBasicMaterial'));
          if(!eligible.some(Boolean)){excludedDraws.push(o);this.unsupported++;}
          else{
            const depth=materials.map((m,i)=>eligible[i]?(simpleDepth(m)?this.depth(m.side):m):hidden);
            all.push({object,host,depth,eligible});
            this.occluders++;
            const receive=materials.map((m,i)=>{if(!eligible[i]||!isPBR(m))return false;if(m.lightMap||m.aoMap||baked(object as PBRMesh)){this.protectedReceivers++;return false;}return true;});
            if(receive.some(Boolean))recipients.push({object,host,eligible:receive});
          }
        }
      }
      for(const child of o.children)visit(child);
    };
    visit(scene);
    if(!recipients.length){this.releaseTarget();for(const b of this.overlays.values())b.material.dispose();this.overlays.clear();draw();return false;}
    const depth=this.ensureTarget(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
    const background=scene.background,shadowEnabled=renderer.shadowMap.enabled,shadowAuto=renderer.shadowMap.autoUpdate,shadowNeeds=renderer.shadowMap.needsUpdate;
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,clearDepth=renderer.autoClearDepth,clearColor=renderer.autoClearColor,scissor=renderer.getScissorTest(),info=renderer.info.autoReset;
    const colorWrites=new Map<THREE.Material,boolean>();
    const visibility=new Map<THREE.Object3D,boolean>();
    const layers=new Map<THREE.Object3D,number>();
    try{
      scene.background=null;renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
      renderer.autoClear=true;renderer.autoClearDepth=true;renderer.autoClearColor=true;renderer.info.autoReset=false;
      // Los helpers pueden actualizar sus materiales incluso cuando están ocultos; se excluyen del dibujo sin sustituirlos.
      for(const o of excludedBranches){visibility.set(o,o.visible);o.visible=false;}
      // Las capas excluyen el dibujo individual sin ocultar posibles hijos que sí escriben profundidad.
      for(const o of excludedDraws){layers.set(o,o.layers.mask);o.layers.mask=0;}
      // Los materiales con deformación o descarte propios conservan sus shaders durante la escritura de profundidad.
      for(const {object,host,depth:materials} of all){object.material=Array.isArray(host)?materials:materials[0]!;for(const m of materials){if(m!==hidden&&!colorWrites.has(m)){colorWrites.set(m,m.colorWrite);m.colorWrite=false;}}}
      renderer.setRenderTarget(depth);renderer.setScissorTest(false);
      if(!this.checked){const gl=renderer.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('AO depth framebuffer incomplete');this.checked=true;}
      renderer.render(scene,camera);
    }finally{
      for(const {object,host} of all)object.material=host;for(const [m,write] of colorWrites)m.colorWrite=write;for(const [o,visible] of visibility)o.visible=visible;for(const [o,mask] of layers)o.layers.mask=mask;
      scene.background=background;renderer.shadowMap.enabled=shadowEnabled;renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowNeeds;
      renderer.autoClear=auto;renderer.autoClearDepth=clearDepth;renderer.autoClearColor=clearColor;renderer.info.autoReset=info;
      renderer.setRenderTarget(target,face,mip);renderer.setScissorTest(scissor);
    }
    const u=this.uniforms;u.centuryAODepth.value=depth.depthTexture;u.centuryAOInvProjection.value.copy(camera.projectionMatrixInverse);u.centuryAOViewport.value.set(w,h);u.centuryAOProjectionScale.value.set(camera.projectionMatrix.elements[0]!,camera.projectionMatrix.elements[5]!);u.centuryAOPerspective.value=camera instanceof THREE.PerspectiveCamera?1:0;u.centuryAORadius.value=radius;u.centuryAOStrength.value=strength;
    const used=new Set<THREE.MeshStandardMaterial>();
    try{
      for(const {object,host,eligible} of recipients){const materials=(Array.isArray(host)?host:[host]).map((m,i)=>{if(!eligible[i]||!isPBR(m))return m;used.add(m);return this.overlay(m);});object.material=Array.isArray(host)?materials:materials[0]!;this.receivers++;}
      draw();
    }finally{for(const {object,host} of all)object.material=host;for(const [host,overlay] of this.overlays)if(!used.has(host)){overlay.material.dispose();this.overlays.delete(host);}}
    return true;
  }
  reset():void{this.releaseTarget();for(const d of this.depths.values())d.dispose();this.depths.clear();this.hidden?.dispose();this.hidden=null;for(const overlay of this.overlays.values())overlay.material.dispose();this.overlays.clear();this.receivers=this.protectedReceivers=this.unsupported=this.occluders=0;}
  diagnostics(){return {targets:this.target?1:0,allocations:this.allocations,releases:this.releases,width:this.target?.width??0,height:this.target?.height??0,estimatedBytes:this.target?this.target.width*this.target.height*8:0,receivers:this.receivers,protectedReceivers:this.protectedReceivers,unsupported:this.unsupported,occluders:this.occluders,variants:this.overlays.size};}
}
