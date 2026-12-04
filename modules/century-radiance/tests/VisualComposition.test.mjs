import test from 'node:test';
import assert from 'node:assert/strict';
import { VisualVolumeRegistry,visualSettings } from '../dist/index.js';
const volume=(overrides={})=>({id:'local',priority:1,weight:1,blendRadius:2,bounds:{min:[-1,-1,-1],max:[1,1,1]},overrides:{exposure:3},...overrides});
test('visual defaults preserve native exposure and neutral effects; invalid values rejected',()=>{
  assert.deepEqual(visualSettings(),{exposure:1.05,autoExposure:0,adaptationSpeed:2,bloomStrength:0,bloomThreshold:1,saturation:1,contrast:1,aoStrength:0,aoRadius:.75});
  for(const settings of [{exposure:0},{saturation:NaN},{bloomStrength:Infinity},{contrast:3},{autoExposure:1.1},{adaptationSpeed:0},{unknown:1}])assert.throws(()=>visualSettings(settings));
});
test('local visual volume blends outside bounds and preserves unrelated settings',()=>{
  const r=new VisualVolumeRegistry(),base=visualSettings({exposure:1});r.set(volume());
  assert.equal(r.resolve(base,[1,0,0]).exposure,3);assert.equal(r.resolve(base,[2,0,0]).exposure,2);assert.deepEqual(r.resolve(base,[3,0,0]),base);
  assert.equal(r.resolve(base,[2,0,0]).saturation,1);
});
test('global and local volume priority and stable ID tie break are deterministic',()=>{
  const r=new VisualVolumeRegistry(),base=visualSettings({exposure:1});r.set(volume({id:'z',weight:.5,overrides:{exposure:4}}));r.set(volume({id:'a',overrides:{exposure:2}}));r.set(volume({id:'global',priority:0,bounds:null,overrides:{exposure:1.5,saturation:.5}}));
  assert.equal(r.resolve(base,[0,0,0]).exposure,3);assert.equal(r.resolve(base,[10,0,0]).exposure,1.5);assert.equal(r.resolve(base,[0,0,0]).saturation,.5);
});
test('volume publication is defensive and invalid changes are atomic',()=>{
  const r=new VisualVolumeRegistry(),v=volume();r.set(v);v.bounds.min[0]=100;v.overrides.exposure=8;
  assert.throws(()=>r.set(volume({weight:2})));assert.throws(()=>r.set(volume({bounds:{min:[2,0,0],max:[1,1,1]}})));assert.equal(r.resolve(visualSettings(),[0,0,0]).exposure,3);r.remove('local');assert.equal(r.count,0);r.set(volume());r.reset();assert.equal(r.count,0);
});

test('AO settings blend and parameter errors identify the exact field and range',()=>{
  const r=new VisualVolumeRegistry();r.set(volume({overrides:{aoStrength:1,aoRadius:2}}));const resolved=r.resolve(visualSettings(),[2,0,0]);assert.equal(resolved.aoStrength,.5);assert.equal(resolved.aoRadius,1.375);assert.throws(()=>visualSettings({aoRadius:0}),/aoRadius.*0.05.*5/);assert.throws(()=>visualSettings({exposure:NaN}),/exposure.*NaN/);
});
