import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const {openHumanDecision,openHumanConfig}=moduleLoader({[path.resolve('lib/agent/usage.ts')]:{recordUsage(){}}})('lib/openhuman/decision.ts');
const request={system:'observed page only',messages:[{role:'user',content:'A dropdown'}],tools:[{name:'browser_action',input_schema:{type:'object'}}],max_tokens:100};
async function fixture(source,fn){
 const dir=await mkdtemp(path.join(tmpdir(),'openhuman-test-'));const binary=path.join(dir,'bridge.mjs');
 await writeFile(binary,'#!/usr/bin/env node\n'+source,{mode:0o700});
 const saved={...process.env};process.env.LELLA_OPENHUMAN_BINARY=binary;process.env.LELLA_OPENHUMAN_MODEL='fixture';process.env.OPENAI_API_KEY='private-fixture-key';
 try{await fn();}finally{for(const k of ['LELLA_OPENHUMAN_BINARY','LELLA_OPENHUMAN_MODEL','OPENAI_API_KEY'])saved[k]===undefined?delete process.env[k]:process.env[k]=saved[k];await rm(dir,{recursive:true,force:true});}
}
test('OpenHuman configuration fails closed',()=>{const old=process.env.LELLA_OPENHUMAN_BINARY;delete process.env.LELLA_OPENHUMAN_BINARY;try{assert.throws(openHumanConfig,/non configurato/);}finally{if(old)process.env.LELLA_OPENHUMAN_BINARY=old;}});
test('bridge keeps secrets in host, allows one provider call, returns proposal only',async()=>fixture(`
let raw='';for await(const c of process.stdin)raw+=c;JSON.parse(raw);
if(process.env.OPENAI_API_KEY)process.exit(2);
const url=process.env.LELLA_OPENHUMAN_GATEWAY+'/chat/completions';
const options={method:'POST',headers:{Authorization:'Bearer '+process.env.LELLA_OPENHUMAN_TOKEN},body:JSON.stringify({messages:[],model:'untrusted-model',tools:[{name:'shell'}]})};
const denied=await fetch(url,{...options,headers:{}});if(denied.status!==401)process.exit(3);
const first=await fetch(url,options);if(first.status!==200)process.exit(4);
const second=await fetch(url,options);if(second.status!==429)process.exit(5);
console.log(JSON.stringify({protocol:1,action:{action:'select',value:'Residente'}}));
`,async()=>{
 let calls=0,usage;const result=await openHumanDecision(request,new AbortController().signal,(i,o)=>usage=[i,o],async(url,options)=>{
  calls++;assert.equal(url,'https://api.openai.com/v1/chat/completions');const body=JSON.parse(options.body);
  assert.equal(body.model,'fixture');assert.equal(body.store,false);assert.equal(body.tools,undefined);assert.equal(body.max_completion_tokens,100);
  return Response.json({usage:{prompt_tokens:12,completion_tokens:3},choices:[]});
 });assert.equal(calls,1);assert.deepEqual(usage,[12,3]);assert.equal(result.content[0].input.value,'Residente');assert.equal(result.content[0].name,'browser_action');
}));
test('invalid output does not produce an executable action',async()=>fixture(`process.stdin.resume();process.stdin.on('end',()=>console.log('not JSON'));`,async()=>{
 await assert.rejects(openHumanDecision(request,new AbortController().signal,()=>{},async()=>{throw Error('must not call');}));
}));
test('cancellation kills bridge and produces no action',async()=>fixture(`process.stdin.resume();setInterval(()=>{},1000);`,async()=>{
 const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),100);
 try{await assert.rejects(openHumanDecision(request,abort.signal,()=>{}),/cancelled/);}finally{clearTimeout(timer);}
}));
