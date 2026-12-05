import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source=await readFile(new URL('../adapters/three/StaticDiffuseComposition.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
const {staticDiffuseMask,hasStaticDiffuse,hasStationaryVisibility,patchStaticDiffuse,emptyMask}=await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
const light=(id,kind,baked,castsShadow=false,textured=false)=>({id,kind,baked,castsShadow,textured});
const fragment='void main() {\n#include <lights_fragment_begin>\n#include <lights_fragment_maps>\n#include <lights_fragment_end>\n}';
const call='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const chunk=['NUM_POINT_LIGHTS','NUM_SPOT_LIGHTS','NUM_SUN_LIGHTS','NUM_DIR_LIGHTS'].map(n=>`#if ${n} > 0\n#pragma unroll_loop_start\nfor ( int i = 0; i < ${n}; i ++ ) {\n${call}\n}\n#pragma unroll_loop_end\n#endif`).join('\n');
test('mask respects native shadow and cookie priority, stable order, and independent kind indices',()=>{
 const lights=[light('s','Directional',true),light('d','Directional',false,true),light('p','Point',true,true),light('m','Point',false,true),light('spot-s','Spot',true),light('spot-d','Spot',false,false,true)];
 assert.deepEqual(staticDiffuseMask(lights),{Point:[0],Spot:[1],Directional:[1]});assert.deepEqual(staticDiffuseMask([lights[0],{...lights[1],castsShadow:false}]).Directional,[0]);
 assert.equal(hasStaticDiffuse(emptyMask),false);assert.throws(()=>staticDiffuseMask([lights[0],lights[0]]),/Duplicate/);
});
test('patch suppresses native direct PBR only for selected Static lights and adds baked contribution once',()=>{
 const shader=patchStaticDiffuse(fragment,chunk,{Point:[0,2],Spot:[],Directional:[1]});
 assert.equal(shader.split(call).length-1,4);
 assert.match(shader,/#if !\(UNROLLED_LOOP_INDEX == 0 \|\| UNROLLED_LOOP_INDEX == 2\)\s+RE_Direct/);assert.match(shader,/#if !\(UNROLLED_LOOP_INDEX == 1\)\s+RE_Direct/);
 assert.equal(shader.split('#if !(').length-1,2);assert.doesNotMatch(shader,/radianceSavedDiffuse/);
 assert.equal(shader.split('reflectedLight.directDiffuse += radianceBaked.indirectDiffuse;').length-1,1);
 assert.ok(shader.includes('#include <lights_fragment_maps>'));assert.ok(shader.includes('#include <lights_fragment_end>'));
 assert.doesNotMatch(shader,/reflectedLight\.directSpecular\s*=/);assert.doesNotMatch(shader,/reflectedLight\.indirectDiffuse\s*=/);
});
test('unsupported shader layout or invalid masks are rejected before binding',()=>{
 const mask={Point:[0],Spot:[],Directional:[]};
 assert.throws(()=>patchStaticDiffuse(fragment,chunk.replaceAll('NUM_POINT_LIGHTS','NUM_CHANGED'),mask),/Unsupported Point/);
 assert.throws(()=>patchStaticDiffuse(fragment,chunk.replace(call,call+call),mask),/Unsupported Point/);
 assert.throws(()=>patchStaticDiffuse(fragment.replace('#include <lights_fragment_end>',''),chunk,mask),/anchors/);
 assert.throws(()=>patchStaticDiffuse(fragment,chunk,{...mask,Point:[2,1]}),/Invalid/);
 assert.throws(()=>patchStaticDiffuse(fragment,chunk,emptyMask),/nonempty/);
});

test('Stationary channels follow native light order and combine visibility before direct PBR without double attenuation',()=>{
 const mask=staticDiffuseMask([light('static','Point',true),{...light('stationary','Point',false,true),stationaryChannel:2},light('movable','Directional',false,true)]);
 assert.deepEqual(mask,{Point:[1],Spot:[],Directional:[],stationary:{Point:[{index:0,channel:2}],Spot:[],Directional:[]}});
 const native=chunk.replace(call,`getPointLightInfo(pointLight, geometryPosition, directLight);\napplyNativeShadow();\n${call}`);
 const shader=patchStaticDiffuse(fragment,native,mask);
 assert.ok(shader.indexOf('radianceUnshadowed = directLight.color')<shader.indexOf('applyNativeShadow();'));
 assert.ok(shader.indexOf('applyNativeShadow();')<shader.indexOf('if(receiveShadow) directLight.color = min'));
 assert.match(shader,/texture2D\(radianceStationaryAtlas,vLightMapUv\)\[2\]/);
 assert.equal(shader.split('radianceStationaryAtlas').length-1,1);
 assert.ok(hasStationaryVisibility(mask));
 const only={...emptyMask,stationary:mask.stationary};const stationary=patchStaticDiffuse(fragment,native,only);
 assert.ok(!hasStaticDiffuse(only));assert.doesNotMatch(stationary,/radianceStaticAtlas|radianceBaked/);
 assert.throws(()=>patchStaticDiffuse(fragment,chunk,mask),/Unsupported Point light evaluation/);
 assert.throws(()=>patchStaticDiffuse(fragment,native,{...mask,Point:[0]}),/Invalid stationary/);
});
