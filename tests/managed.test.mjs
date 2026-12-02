import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';import {moduleLoader} from './server-module-loader.mjs';
const records=new Map();const runtime=moduleLoader({[path.resolve('lib/agent/secure-store.ts')]:{getSecure:(owner)=>records.get(owner),putSecure:(owner,key,value)=>records.set(owner,value)}})('lib/managed/runtime.ts');
test('managed views are owner-scoped and never disclose provider session identifiers',()=>{records.set('a',[{id:'local',sessionId:'remote-secret',state:'waiting'}]);assert.equal(runtime.managedView('a','local').sessionId,undefined);assert.throws(()=>runtime.managedView('b','local'));});
test('explicit embedded browser requests bypass paid research classification',async()=>{
 const priorRuntime=process.env.LELLA_AGENT_RUNTIME,priorKey=process.env.OPENAI_API_KEY;
 process.env.LELLA_AGENT_RUNTIME='hybrid';process.env.OPENAI_API_KEY='fixture';
 const {managedRoute}=moduleLoader({[path.resolve('lib/managed/runtime.ts')]:{managedTasks:()=>[]}})('lib/managed/chat.ts');
 try{assert.equal(await managedRoute('owner','thread',[{role:'user',content:'Apri example.com nel browser integrato e clicca Learn more'}],new AbortController().signal),null);}finally{if(priorRuntime===undefined)delete process.env.LELLA_AGENT_RUNTIME;else process.env.LELLA_AGENT_RUNTIME=priorRuntime;if(priorKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=priorKey;}
});
test('explicit browser capability is recognized independently of the model plan',()=>{
 const {explicitBrowserInteraction}=moduleLoader()('lib/agent/routing.ts');
 assert.equal(explicitBrowserInteraction('Nel browser controllato verifica la pagina già raggiunta'),true);
 assert.equal(explicitBrowserInteraction('Use the embedded browser and click the link'),true);
 assert.equal(explicitBrowserInteraction('Compare three public resources'),false);
});
