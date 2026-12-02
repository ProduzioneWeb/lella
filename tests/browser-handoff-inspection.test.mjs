import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const id='a'.repeat(32);
function fixture(){
 const job={id,threadId:'thread',status:'completed',state:'completed',sessionKey:'original'};
 const session={owner:'owner',taskId:id,controlRevision:2,browser:{isConnected:()=>true}};
 let reads=0,afterRead=()=>{};
 const load=moduleLoader({
  [path.resolve('lib/agent/task-journal.ts')]:{listJobs:owner=>owner==='owner'?[job]:[]},
  [path.resolve('lib/browser-session.ts')]:{restoreOwnerSessions:async()=>{},browserSession:key=>key==='original'?session:null,readBrowser:async key=>{assert.equal(key,'original');reads++;afterRead();return {url:'https://serviziweb2.inps.it/current',text:'Observed page'};}},
  [path.resolve('lib/browser-active-page.ts')]:{activeBrowserPage:()=>({isClosed:()=>false})},
 });
 return {...load('lib/browser-handoff-inspection.ts'),job,session,reads:()=>reads,afterRead:fn=>afterRead=fn};
}
test('completed handback reads original session without restarting completed work',async()=>{
 const f=fixture(),before=JSON.stringify(f.job);
 assert.equal(f.completedHandoffTask('owner','thread',`Riprendi attività ${id}. Ho completato il passaggio manuale.`)?.id,id);
 const result=await f.inspectHandoffTask('owner','thread',id);
 assert.equal(result.sameSession,true);assert.equal(result.readOnly,true);assert.equal(f.reads(),1);assert.equal(JSON.stringify(f.job),before);
});
for(const mode of ['owner','thread','task','cancelled','unfinished','foreign-session','reassigned-session','disconnected','manual','login','payment','busy'])test(`handback inspection refuses ${mode}`,async()=>{
 const f=fixture();let owner='owner',thread='thread',task=id;
 if(mode==='owner')owner='other';if(mode==='thread')thread='other';if(mode==='task')task='b'.repeat(32);
 if(mode==='cancelled')f.job.state='cancelled';if(mode==='unfinished')f.job.status='interrupted';
 if(mode==='foreign-session')f.session.owner='other';if(mode==='reassigned-session')f.session.taskId='other';
 if(mode==='disconnected')f.session.browser.isConnected=()=>false;
 if(mode==='manual')f.session.manual=true;if(mode==='login')f.session.awaitingLogin=true;if(mode==='payment')f.session.awaitingPayment=true;if(mode==='busy')f.session.workerBusy=true;
 await assert.rejects(f.inspectHandoffTask(owner,thread,task));assert.equal(f.reads(),0);
});
test('a generic follow-up does not expose completed task inspection',()=>{const f=fixture();assert.equal(f.completedHandoffTask('owner','thread','Continue my order'),undefined);});
test('control change invalidates the observation',async()=>{const f=fixture();f.afterRead(()=>f.session.controlRevision++);await assert.rejects(f.inspectHandoffTask('owner','thread',id),/controllo/);});

for(const change of ['cancelled','reassigned'])test(`inspection discards evidence when task is ${change} while reading`,async()=>{const f=fixture();f.afterRead(()=>{if(change==='cancelled')f.job.state='cancelled';else f.session.taskId='another-task';});await assert.rejects(f.inspectHandoffTask('owner','thread',id),/controllo/);});
