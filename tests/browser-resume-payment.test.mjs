import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';

for(const card of [true,false]){
 test('manual resume '+(card?'offers card entry without starting worker':'continues when no card entry is needed'),async()=>{
  const session={id:'resume-test',provider:'local',manual:true,awaitingLogin:true,manualRequired:true,taskId:'original-task',browser:{isConnected:()=>true,contexts:()=>[{pages:()=>[{isClosed:()=>false,locator:()=>({waitFor:async()=>{}}),on:()=>{},url:()=>"https://example.test"}]}]}};
  const overrides=new Map();
  overrides.set(path.resolve('lib/browser-session.ts'),{
   ownedBrowserSession:owner=>owner==='owner'?session:null,
   saveLocalState:async()=>{},
   persistOwnerSessions:()=>{},
   resumeBrowser:()=>{session.manual=false;session.awaitingLogin=false;session.awaitingPayment=false;session.manualRequired=false;return {taskId:session.taskId};}
  });
  overrides.set(path.resolve('lib/browser-payment.ts'),{needsCardEntry:async()=>card});
  const interact=moduleLoader(Object.fromEntries(overrides))('lib/browser-interaction.ts').browserInteraction;
  await assert.rejects(()=>interact('other',{action:'resume',liveUrl:'view'}));
  const result=await interact('owner',{action:'resume',liveUrl:'view'});
  assert.equal(result.paymentRequired,card);
  assert.equal(result.resumed,!card);
  assert.equal(result.taskId,'original-task');
  assert.equal(session.manual,false);
  assert.equal(session.awaitingLogin,card);
  assert.equal(session.awaitingPayment,card);
  assert.equal(session.manualRequired,false);
 });
}
