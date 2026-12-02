import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
function fixture(){
 let alive=true,connected=true,ready=true,payment=false,resumes=0;
 const session={id:'session',provider:'openbot',manual:true,awaitingLogin:true,taskId:'task',browser:{isConnected:()=>connected}};
 const page={isClosed:()=>false,url:()=> 'https://example.com/current-step',locator:()=>({waitFor:async()=>{if(!ready)throw Error('timeout');}})};
 const overrides={
  [path.resolve('lib/browser-active-page.ts')]:{activeBrowserPage:()=>page},
  [path.resolve('lib/browser-payment.ts')]:{needsCardEntry:async()=>payment},
  [path.resolve('lib/browser-session.ts')]:{
   ownedBrowserSession:owner=>owner==='owner'&&alive?session:undefined,
   resumeBrowser:()=>{resumes++;session.manual=false;session.awaitingLogin=false;return {taskId:session.taskId};},
   persistOwnerSessions:()=>{},saveLocalState:async()=>{},
  },
 };
 const interaction=moduleLoader(overrides)('lib/browser-interaction.ts').browserInteraction;
 return {session,call:(action,owner='owner')=>interaction(owner,{action,liveUrl:'view'}),setAlive:v=>alive=v,setConnected:v=>connected=v,setReady:v=>ready=v,setPayment:v=>payment=v,resumes:()=>resumes};
}
test('handoff status is owner scoped, restores manual state and contains no page contents',async()=>{
 const f=fixture();assert.deepEqual(await f.call('session-state'),{manual:true,controlRevision:0,workerBusy:false,awaitingInput:true,paymentRequired:false,taskId:'task'});
 await assert.rejects(f.call('session-state','other'),/Sessione scaduta/);
 assert.equal(f.resumes(),0);
});
test('resume keeps manual control when disconnected or page readiness fails',async()=>{
 const f=fixture();f.setConnected(false);await assert.rejects(f.call('resume'),/Browser non raggiungibile/);
 f.setConnected(true);f.setReady(false);await assert.rejects(f.call('resume'),/Browser non raggiungibile/);
 assert.equal(f.session.manual,true);assert.equal(f.session.awaitingLogin,true);assert.equal(f.resumes(),0);
});
test('resume checks session again after queueing, rejecting an expired session',async()=>{
 const f=fixture();const pending=f.call('resume');f.setAlive(false);await assert.rejects(pending,/Sessione scaduta/);assert.equal(f.resumes(),0);
});
test('healthy same-session resume returns original task and payment still gates continuation',async()=>{
 const f=fixture();assert.deepEqual(await f.call('resume'),{resumed:true,paymentRequired:false,taskId:'task'});assert.equal(f.session.manual,false);
 const p=fixture();p.setPayment(true);assert.deepEqual(await p.call('resume'),{resumed:false,paymentRequired:true,taskId:'task'});assert.equal(p.session.awaitingPayment,true);assert.equal(p.session.awaitingLogin,true);
});
