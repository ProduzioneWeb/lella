import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';import {moduleLoader} from './server-module-loader.mjs';
test('reconnect uses only running computer lookup, never ensure or restart',async()=>{
 const oldFetch=globalThis.fetch,keys=['LELLA_OPENBOT_SUPERVISOR_TOKEN','LELLA_OPENBOT_COMPUTER_SECRET'],old=keys.map(k=>process.env[k]);keys.forEach(k=>process.env[k]='fixture-only-secret-'.repeat(2));let status='running',calls=0;
 const id='a'.repeat(48),browser={};
 const load=moduleLoader();
 const {chromium}=await import('playwright-core');const connect=chromium.connectOverCDP;
 chromium.connectOverCDP=async(url)=>{assert.equal(url,'ws://127.0.0.1:2345/lella/cdp');calls++;return browser;};
 globalThis.fetch=async(url,options)=>{assert.equal(new URL(url).pathname,'/computers');assert.equal(options.method,undefined);return {ok:true,json:async()=>({computers:[{botId:id,container:'lella-computer-'+id,port:2345,status}]})};};
 try{const {connectComputer}=load('lib/openbot/client.ts');assert.equal(await connectComputer(id,true),browser);status='exited';await assert.rejects(connectComputer(id,true));assert.equal(calls,1);}
 finally{globalThis.fetch=oldFetch;chromium.connectOverCDP=connect;keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
});
test('disconnected cached session restores exact existing computer and preserves task/control binding',async()=>{
 const key='restore-fixture',owner='owner',id='computer',before=globalThis.lellaBrowserSessions;
 const saved={key,owner,id,provider:'openbot',expires:Date.now()+60000,liveUrl:'/original',taskId:'original-task',manual:true,controlRevision:4};
 const disconnected={...saved,browser:{isConnected:()=>false}},context={route:async()=>{},pages:()=>[{url:()=> 'https://serviziweb2.inps.it/current'}]};
 const browser={isConnected:()=>true,contexts:()=>[context]};let calls=0;
 globalThis.lellaBrowserSessions=new Map([[key,disconnected]]);
 const load=moduleLoader({[path.resolve('lib/agent/secure-store.ts')]:{getSecure:()=>[saved]},[path.resolve('lib/browser-checkout-recovery.ts')]:{trackCheckoutNavigation:()=>{}},[path.resolve('lib/openbot/client.ts')]:{computerId:()=>id,connectComputer:async(actual,existing)=>{assert.equal(actual,id);assert.equal(existing,true);calls++;return browser;}}});
 try{const s=load('lib/browser-session.ts');await s.restoreOwnerSessions(owner);const restored=s.browserSession(key);assert.equal(restored.browser,browser);assert.equal(restored.taskId,saved.taskId);assert.equal(restored.manual,true);assert.equal(restored.controlRevision,4);await s.restoreOwnerSessions(owner);assert.equal(calls,1);}
 finally{globalThis.lellaBrowserSessions=before;}
});
