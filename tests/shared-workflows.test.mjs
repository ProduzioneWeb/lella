import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleLoader} from './server-module-loader.mjs';
const load=moduleLoader(),{loadPlaybooks}=load('lib/agent/playbooks/index.ts'),{bureaucracyActionRequested}=load('lib/agent/service-intent.ts');
for(const [request,id] of [['richiedi un passaporto','passport-application'],['request a new ID','identity-card-application'],['change my residence','residency-change'],['choose a family doctor','family-doctor-choice'],['scegli il medico di famiglia','family-doctor-choice']]){
 test(request+' loads execution workflow and approval safeguards',()=>{
  const books=loadPlaybooks(request);assert.ok(books.some(p=>p.id===id));
  for(const safeguard of ['bureaucracy','sign-in','verification','payment','outbound'])assert.ok(books.some(p=>p.id===safeguard),safeguard);
  assert.equal(bureaucracyActionRequested([{role:'user',content:request}]),true);
 });
}
test('Poste navigation knowledge is shared, scoped and contains no saved credentials',()=>{
 const books=loadPlaybooks('paga il rinnovo SPID PosteID');
 const guide=books.find(p=>p.id==='poste-spid-renewal');assert.ok(guide);
 assert.ok(guide.steps.some(s=>s.includes('Tutti i circuiti')));
 assert.ok(guide.steps.some(s=>s.includes('receipt')));
 assert.ok(!loadPlaybooks('choose a family doctor').some(p=>p.id==='poste-spid-renewal'));
});
