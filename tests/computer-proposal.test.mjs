import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const controls=new Map();
const {bindVisualClick,computerProposal}=moduleLoader({[path.resolve('lib/browser-controls.ts')]:{boundControl:(_p,id)=>controls.get(id)},[path.resolve('lib/agent/usage.ts')]:{recordUsage:()=>{}}})('lib/browser-agent-runtime/computer.ts');
const bound={locator:{boundingBox:async()=>({x:10,y:10,width:50,height:50}),isVisible:async()=>true,isEnabled:async()=>true}};
test('visual click requires exactly one currently bound control',async()=>{
 controls.set('a',bound);controls.set('b',bound);
 const click={type:'click',button:'left',x:30,y:30};
 assert.equal((await bindVisualClick({},['a'],click)).element,'a');
 assert.equal(await bindVisualClick({},['a','b'],click),null);
 assert.equal(await bindVisualClick({},['a'],{type:'type',text:'secret'}),null);
 assert.equal(await bindVisualClick({},['a'],{...click,x:Infinity}),null);
});
test('computer provider rejects batched actions and safety checks',async()=>{
 const prior=[process.env.OPENAI_API_KEY,process.env.OPENAI_COMPUTER_MODEL];process.env.OPENAI_API_KEY='test';process.env.OPENAI_COMPUTER_MODEL='test-model';
 try{for(const call of [{actions:[{type:'click'},{type:'type'}]},{actions:[{type:'click'}],pending_safety_checks:[{id:'check'}]}]){
  const result=await computerProposal({screenshot:'fixture',goal:'Find search',taskId:'test'},new AbortController().signal,()=>{},async()=>({ok:true,json:async()=>({status:'completed',output:[{type:'computer_call',...call}],usage:{}})}));assert.equal(result,null);
 }}finally{for(const [i,key] of ['OPENAI_API_KEY','OPENAI_COMPUTER_MODEL'].entries())if(prior[i]===undefined)delete process.env[key];else process.env[key]=prior[i];}
});
