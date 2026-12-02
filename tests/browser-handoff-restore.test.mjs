import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
test('reload restores only owned, live, unfinished tasks from the requested conversation',async()=>{
 const jobs=[
  {id:'valid',threadId:'chat',sessionKey:'valid'},
  {id:'other-chat',threadId:'other',sessionKey:'other-chat'},
  {id:'completed',threadId:'chat',sessionKey:'completed',status:'completed'},
  {id:'cancelled',threadId:'chat',sessionKey:'cancelled',state:'cancelled'},
  {id:'expired',threadId:'chat',sessionKey:'expired'},
  {id:'other-owner',threadId:'chat',sessionKey:'other-owner'},
  {id:'disconnected',threadId:'chat',sessionKey:'disconnected'},
  {id:'replaced',threadId:'chat',sessionKey:'replaced'},
 ];
 const sessions=Object.fromEntries(jobs.map(job=>[job.id,{taskId:job.id,owner:'owner',expires:Date.now()+60000,liveUrl:'https://view/'+job.id,manual:true,awaitingLogin:true,browser:{isConnected:()=>true}}]));
 sessions.expired.expires=0;sessions['other-owner'].owner='someone';sessions.disconnected.browser.isConnected=()=>false;sessions.replaced.taskId='another-task';
 const {restoreHandoffCards}=moduleLoader({
  [path.resolve('lib/agent/task-journal.ts')]:{listJobs:owner=>owner==='owner'?jobs:[]},
  [path.resolve('lib/browser-session.ts')]:{restoreOwnerSessions:async()=>{},browserSession:key=>sessions[key]},
 })('lib/browser-handoff-restore.ts');
 const result=await restoreHandoffCards('owner','chat',jobs.map(job=>job.id));
 assert.deepEqual(result,[{taskId:'valid',live:'https://view/valid',running:false,actionRequired:true,paymentRequired:false,manualRequired:false}]);
 assert.equal(sessions.valid.manual,true);
 assert.deepEqual(await restoreHandoffCards('someone','chat',['valid']),[]);
 assert.deepEqual(await restoreHandoffCards('owner','chat',[]),[]);
});
