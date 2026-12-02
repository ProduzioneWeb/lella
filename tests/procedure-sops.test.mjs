import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleLoader} from './server-module-loader.mjs';
const load=moduleLoader();
const {loadPlaybooks}=load('lib/agent/playbooks/index.ts');
const {procedureSops}=load('lib/agent/playbooks/procedure-sops.ts');
test('procedure guidance reaches chat playbooks only for relevant requests',()=>{
 for(const [q,id] of [['renew identity card','cie'],['passaporto','passport'],['change residence','residence'],['family doctor','doctor'],['NASpI','naspi'],['PosteID','posteid']]){
  const guide=loadPlaybooks(q).find(p=>p.id===`sop-${id}`);
  assert.ok(guide,q); assert.ok(guide.steps.some(s=>s.includes('Official sources')));
 }
 assert.equal(loadPlaybooks('order a pizza').filter(p=>p.id.startsWith('sop-')).length,0);
 assert.equal(loadPlaybooks('INPS pensione').some(p=>p.id==='sop-naspi'),false);
});
test('sources have explicit provenance and local rules are conditional',()=>{
 for(const s of procedureSops){assert.ok(s.review);assert.ok(s.jurisdiction);for(const url of s.sources)assert.equal(new URL(url).protocol,'https:');}
 const doctor=procedureSops.find(s=>s.id==='doctor');
 assert.match(doctor.jurisdiction,/ONLY after confirming region/);
 assert.match(doctor.steps.join(' '),/first SSR registration.*subsequent changes/);
 assert.match(doctor.steps.join(' '),/not evidence of available capacity/);
});
test('guidance separates submission from official completion and retains approval executor',()=>{
 for(const s of procedureSops){
  const guide=loadPlaybooks(s.id==='cie'?'identity card':s.id==='residence'?'change residence':s.id==='doctor'?'family doctor':s.id).find(p=>p.id===`sop-${s.id}`);
  assert.ok(guide);assert.match(guide.steps.join(' '),/execution-layer approval/);
 }
 assert.match(procedureSops.find(s=>s.id==='posteid').steps.join(' '),/Hidden text is not evidence/);
 assert.match(procedureSops.find(s=>s.id==='naspi').steps.join(' '),/Submission is not approval/);
});
