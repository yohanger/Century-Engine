export function patchEnvironment(fragment:string,chunk:string,physical:string):string {
  const physicalAnchor='#include <lights_physical_pars_fragment>',diffuseEquation=/vec3\s+indirectDiffuse\s*=\s*diffuse\s*\*\s*cosineWeightedIrradiance\s*;/g;
  const anchor='#include <envmap_physical_pars_fragment>',diffuse=/return\s+PI\s*\*\s*envMapColor\.rgb\s*\*\s*envMapIntensity\s*;/g,specular=/vec4\s+envMapColor\s*=\s*textureCubeUV\(\s*envMap\s*,\s*envMapRotation\s*\*\s*reflectVec\s*,\s*roughness\s*\)\s*;/g;
  if(fragment.split(physicalAnchor).length!==2||[...physical.matchAll(diffuseEquation)].length!==1||fragment.split(anchor).length!==2||[...chunk.matchAll(diffuse)].length!==1||[...chunk.matchAll(specular)].length!==1)throw new Error('Unsupported native environment shader contract');
  const functions=`
#ifdef USE_ENVMAP
uniform float centurySkyDiffuse;
uniform vec3 centurySkyVisibilityPositive;
uniform vec3 centurySkyVisibilityNegative;
float centurySkyVisibility(vec3 direction) {
  vec3 d=normalize(direction);
  return clamp(dot(d*d,mix(centurySkyVisibilityNegative,centurySkyVisibilityPositive,step(vec3(0.0),d))),0.0,1.0);
}
uniform vec2 centuryCaptureActive;
uniform vec2 centuryCaptureBlend;
uniform vec2 centuryCapturePriority;
uniform mat3 centuryCaptureAxesA;
uniform mat3 centuryCaptureAxesB;
float centuryInfluence(vec3 p, vec4 c, vec3 extent, mat3 axes, float blend) {
  vec3 q = transpose(axes)*(p-c.xyz);
  vec3 edge = extent-abs(q);
  return clamp((c.w<0.5?extent.x-length(q):min(edge.x,min(edge.y,edge.z)))/max(blend,0.000001),0.0,1.0);
}
uniform sampler2D centuryDepthA;
uniform sampler2D centuryDepthB;
float centuryCaptureVisibility(sampler2D depths,vec3 q){
  float distance=length(q);if(distance<0.000001)return 1.0;
  vec3 a=abs(q);float m=max(a.x,max(a.y,a.z));int f;vec2 uv;
  if(a.x==m){f=q.x>0.0?0:1;uv=vec2(q.x>0.0?-q.z:q.z,-q.y)/a.x;}
  else if(a.y==m){f=q.y>0.0?2:3;uv=vec2(q.x,q.y>0.0?q.z:-q.z)/a.y;}
  else{f=q.z>0.0?4:5;uv=vec2(q.z>0.0?q.x:-q.x,-q.y)/a.z;}
  int n=textureSize(depths,0).x;ivec2 p=clamp(ivec2(floor((uv+1.0)*float(n)*0.5)),ivec2(0),ivec2(n-1));
  float depth=texelFetch(depths,ivec2(p.x,p.y+f*n),0).r;
  return step(distance,depth+0.04+depth*0.025);
}
uniform sampler2D centuryReflectionA;
uniform sampler2D centuryReflectionB;
uniform vec4 centuryCaptureA;
uniform vec4 centuryCaptureB;
uniform vec3 centuryExtentA;
uniform vec3 centuryExtentB;
vec3 centuryProjectedDirection(vec3 p, vec3 d, vec4 c, vec3 extent, mat3 axes) {
  vec3 world = p-c.xyz;
  vec3 q = transpose(axes)*world;
  vec3 localD = transpose(axes)*d;
  float t;
  if (c.w < 0.5) {
    if (length(q) >= extent.x) return d;
    float b = dot(q,localD);
    t = -b + sqrt(max(0.0,b*b+extent.x*extent.x-dot(q,q)));
  } else {
    if (any(greaterThanEqual(abs(q),extent))) return d;
    vec3 boundary = mix(-extent,extent,step(vec3(0.0),localD));
    vec3 dist = (boundary-q)/mix(vec3(1.0),localD,step(vec3(0.000001),abs(localD)));
    dist = mix(vec3(1e20),dist,step(vec3(0.000001),abs(localD)));
    t = min(dist.x,min(dist.y,dist.z));
  }
  vec3 v = world+t*d;
  return t>0.0 && dot(v,v)>0.000001 ? normalize(v) : d;
}
#endif
`;
  const patch=chunk.replace(diffuse,'return PI * envMapColor.rgb * envMapIntensity * centurySkyVisibility(worldNormal);').replace(specular,`vec3 centuryPosition = cameraPosition + vec3(dot(-vViewPosition,viewMatrix[0].xyz),dot(-vViewPosition,viewMatrix[1].xyz),dot(-vViewPosition,viewMatrix[2].xyz));
float a = centuryCaptureActive.x * centuryInfluence(centuryPosition,centuryCaptureA,centuryExtentA,centuryCaptureAxesA,centuryCaptureBlend.x);
float b = centuryCaptureActive.y * centuryInfluence(centuryPosition,centuryCaptureB,centuryExtentB,centuryCaptureAxesB,centuryCaptureBlend.y);
if(a>0.0) a *= centuryCaptureVisibility(centuryDepthA,centuryPosition-centuryCaptureA.xyz);
if(b>0.0) b *= centuryCaptureVisibility(centuryDepthB,centuryPosition-centuryCaptureB.xyz);
if(centuryCapturePriority.x>centuryCapturePriority.y) b *= (1.0-a);
else if(centuryCapturePriority.y>centuryCapturePriority.x) a *= (1.0-b);
else { float sum=max(1.0,a+b); a/=sum; b/=sum; }
vec4 envMapColor = textureCubeUV(envMap,envMapRotation * reflectVec,roughness) * max(0.0,1.0-a-b) * centurySkyVisibility(reflectVec);
if(a>0.0) envMapColor += textureCubeUV(centuryReflectionA,centuryProjectedDirection(centuryPosition,reflectVec,centuryCaptureA,centuryExtentA,centuryCaptureAxesA),roughness)*a;
if(b>0.0) envMapColor += textureCubeUV(centuryReflectionB,centuryProjectedDirection(centuryPosition,reflectVec,centuryCaptureB,centuryExtentB,centuryCaptureAxesB),roughness)*b;`);
  return fragment.replace(anchor,()=>functions+patch).replace(physicalAnchor,()=>physical.replace(diffuseEquation,eq=>eq+'\n#ifdef USE_ENVMAP\nindirectDiffuse *= centurySkyDiffuse;\n#endif\n')); 
}

export function patchCaptureDiffuse(fragment:string,physical:string):string {
  const anchor='#include <lights_physical_pars_fragment>',equation=/vec3\s+indirectDiffuse\s*=\s*diffuse\s*\*\s*cosineWeightedIrradiance\s*;/g;
  if(fragment.split(anchor).length!==2||[...physical.matchAll(equation)].length!==1)throw new Error('Unsupported capture diffuse contract');
  return fragment.replace(anchor,()=>physical.replace(equation,eq=>eq+'\n#ifdef USE_ENVMAP\nindirectDiffuse *= 0.0;\n#endif\n'));
}
