import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleLoader} from './server-module-loader.mjs';

test('hosted-field adapter sends intent only, validates readiness, and never collects CVC',async()=>{
 const original={window:globalThis.window,document:globalThis.document,fetch:globalThis.fetch};
 const fields=[],submissions=[],scripts=[];let stateCallback,done,unmounted=0;
 globalThis.window={VGSCollect:{create:(vault,env,state)=>{assert.equal(vault,'tntFixture123');assert.equal(env,'sandbox');stateCallback=state;return {setRouteId:id=>assert.equal(id,'route-fixture'),field:(selector,options)=>{fields.push({selector,options});return {promise:Promise.resolve()};},submit:(url,options,success)=>{submissions.push({url,options});done=success;},unmount:()=>unmounted++};}}};
 globalThis.document={createElement:()=>({remove(){}}),head:{appendChild:s=>{scripts.push(s);queueMicrotask(()=>s.onload());}}};
 const intent={intent:'a'.repeat(64),expires:Date.now()+600000,vaultId:'tntFixture123',environment:'sandbox',routeId:'route-fixture',path:'/api/payments/vault/callback'};
 globalThis.fetch=async(url,options)=>{assert.equal(url,'/api/payments/vault');assert.deepEqual(JSON.parse(options.body),{action:'capture',consent:true});return {ok:true,json:async()=>intent};};
 try{
  const client=moduleLoader()('lib/payments/collect-client.ts');
  assert.deepEqual(await client.createVaultCapture(true),intent);
  const values=[];const mounted=await client.mountVaultFields(intent,{holder:'#holder',number:'#number',expiry:'#expiry'},v=>values.push(v));
  assert.equal(scripts.length,1);assert.equal(scripts[0].src,'https://js.verygoodvault.com/vgs-collect/4.0.1/vgs-collect.js');assert.match(scripts[0].integrity,/^sha384-/);assert.equal(scripts[0].crossOrigin,'anonymous');
  assert.deepEqual(fields.map(f=>f.options.name),['card_holder','card_number','card_expiry']);
  await assert.rejects(()=>mounted.save(),/Complete/);
  stateCallback({card_holder:{isValid:true},card_number:{isValid:true},card_expiry:{isValid:true}});
  const pending=mounted.save();await assert.rejects(()=>mounted.save(),/Complete/);
  assert.deepEqual(submissions,[{url:'/api/payments/vault/callback',options:{data:{intent:intent.intent}}}]);
  done(200,{saved:true,id:'reference-only',extra:'must not leak'});assert.deepEqual(await pending,{id:'reference-only'});
  mounted.dispose();assert.equal(unmounted,1);await assert.rejects(()=>mounted.save());
  await assert.rejects(()=>client.mountVaultFields({...intent,expires:0},{holder:'#h',number:'#n',expiry:'#e'},()=>{}),/expired/);
 }finally{Object.assign(globalThis,original);}
});
