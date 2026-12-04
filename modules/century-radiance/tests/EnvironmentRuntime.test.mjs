import test from 'node:test';
import assert from 'node:assert/strict';
import { CaptureHistory, RevisionWork, reflectionCandidates } from '../dist/index.js';

test('capture history retains a failed sky operation across later successful local captures',()=>{
  const history=new CaptureHistory();
  assert.throws(()=>history.run('Sky Light',1,report=>{report({stage:'hdr-before-draw',face:0,errors:[0x502],object:'wall'});throw new Error('GL_INVALID_OPERATION');}),/GL_INVALID_OPERATION/);
  assert.equal(history.run('sphere',1,report=>{report({stage:'hdr-render',face:0,errors:[]});return 42;}),42);
  history.run('box',2,()=>null);
  const d=history.diagnostics();assert.equal(d.total,3);assert.equal(d.failures,1);assert.equal(d.lastFailure.capture,'Sky Light');assert.deepEqual(d.lastFailure.events[0].errors,[0x502]);assert.equal(history.latest().capture,'box');
  d.lastFailure.events[0].errors[0]=0;assert.equal(history.diagnostics().lastFailure.events[0].errors[0],0x502);
});
test('capture history caps retained attempts and events while retaining latest failure',()=>{
  const history=new CaptureHistory(2,2);assert.throws(()=>history.run('sky',1,report=>{for(let i=0;i<8;i++)report({stage:'render',face:0,errors:[]});report({stage:'draw',face:0,errors:[0x502]});throw Error('failure');}));
  for(let i=0;i<3;i++)history.run('local'+i,1,()=>null);
  const d=history.diagnostics();assert.equal(d.attempts.length,2);assert.equal(d.total,4);assert.equal(d.lastFailure.events.length,2);assert.equal(d.lastFailure.droppedEvents,7);assert.equal(d.lastFailure.events[1].errors[0],0x502);
});
test('revision work skips stable frames and commits the post-work attachment revision',()=>{
  let clock=0,revision=0,attachments=0,calls=0;const gate=new RevisionWork(()=>++clock),read=()=>[revision,attachments,true],update=()=>{calls++;attachments++;};
  assert.equal(gate.run(read,update),true);for(let i=0;i<90;i++)assert.equal(gate.run(read,update),false);
  revision++;assert.equal(gate.run(read,update),true);assert.equal(calls,2);assert.equal(gate.diagnostics().skips,90);assert.equal(gate.diagnostics().stages.update.calls,2);
});
test('revision work invalidates on every token, reset and failed transaction',()=>{
  const gate=new RevisionWork(),tokens=[1,2,3,false,'on'];const read=()=>tokens;let count=0;const update=()=>{count++;};gate.run(read,update);
  for(let i=0;i<tokens.length;i++){tokens[i]=String(tokens[i])+'!';assert.equal(gate.run(read,update),true);assert.equal(gate.run(read,update),false);}
  gate.invalidate();assert.throws(()=>gate.run(read,()=>{throw Error('failed');}));assert.equal(gate.run(read,update),true);assert.equal(count,7);
});
test('stable selection work is bounded independently of mesh count after publication',()=>{
  const captures=[{id:'s',shape:'Sphere',center:[0,0,0],radius:10,blend:1,priority:1}];let revision=0,queries=0;
  for(const meshes of [8,128,1024]){const gate=new RevisionWork(),initial=queries;const read=()=>[revision,meshes];const update=()=>{for(let i=0;i<meshes;i++){reflectionCandidates(captures,[0,0,0,1,1,1]);queries++;}};gate.run(read,update);for(let i=0;i<120;i++)gate.run(read,update);assert.equal(queries-initial,meshes);revision++;gate.run(read,update);assert.equal(queries-initial,meshes*2);}
});
