import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from './server-module-loader.mjs';

for(const stage of ['computer','connection'])test(`browser ${stage} outage survives the browser adapter and stops paid model repairs`,async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lella-offline-chat-'));
 const env={LELLA_SECURE_DIRECTORY:dir,LELLA_RULES_DIRECTORY:dir,OPENAI_API_KEY:'fixture'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 let calls=0,attempts=0;
 const tool=(name,input)=>({content:[{type:'tool_use',id:'call-'+calls,name,input}]});
 const load=moduleLoader({
  [path.resolve('lib/managed/chat.ts')]:{managedRoute:async()=>null},
  [path.resolve('lib/browser-session.ts')]:{
   browserSession:()=>undefined,existingTargetKey:()=>undefined,targetSessionKey:()=>`offline-${stage}`,
   createBrowser:async()=>{attempts++;throw new (load('lib/browser-runtime-error.ts').BrowserRuntimeUnavailable)(stage);}
  },
  [path.resolve('lib/browser-worker.ts')]:{browserTaskTool:{name:'run_browser_task'},runBrowserTask:async(input,owner,emit,routing,signal)=>
   load('lib/browser-agent.ts').browserTool('browser_open',{url:input.start_url,reason:input.reason},owner,emit,routing,signal)},
  [path.resolve('lib/agent/llm.ts')]:{llm:{complete:async()=>{
   calls++;assert.ok(calls<=2,'an infrastructure outage cannot be repaired by another model call');
   if(calls===1)return {...tool('prepare_turn',{messages:[{id:'checkout-offline',kind:'new_task'}],scope:{subject:'shopping',place:'',person:'',occasion:''},deliverable:'Prepare checkout for the items in my basket',filters:[],constraints:[],missing:[],domains:[],conflicts:[],plan:{intent:'action',capability:'checkout',maxResults:1,fields:['total']}}),retrievedSources:['https://shop.example/cart']};
   return tool('run_browser_task',{start_url:'https://shop.example/cart',goal:'Prepare checkout',reason:'action',timezone:'Europe/Rome',known:[],rules:[]});
  }}}
 });
 try{
  const {POST}=load('app/api/chat/route.ts');
  const res=await POST(new NextRequest('http://127.0.0.1:3000/api/chat',{method:'POST',headers:{origin:'http://127.0.0.1:3000',host:'127.0.0.1:3000','content-type':'application/json',accept:'application/x-ndjson'},body:JSON.stringify({requestId:'checkout-offline',conversationId:'offline-fixture',messages:[{role:'user',content:'I want to proceed with the items in my basket'}]})}));
  const events=(await res.text()).trim().split('\n').map(x=>JSON.parse(x));
  assert.equal(calls,2);assert.equal(attempts,1);
  assert.equal(events.at(-1).code,'browser_runtime_unavailable');
  assert.match(events.at(-1).error,stage==='computer'?/computer di Lella non è disponibile/:/collegarmi al computer di Lella/);
  assert.ok(!events.some(e=>e.type==='final'||e.type==='approval'));
 }finally{for(const k of Object.keys(env)){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}fs.rmSync(dir,{recursive:true,force:true});}
});
