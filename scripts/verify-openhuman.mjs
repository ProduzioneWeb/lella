// Runs the actual compiled Rust/OpenHuman runtime against an in-process model fixture.
// No real API keys, credentials, external sites or paid requests are used.
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from '../tests/server-module-loader.mjs';
process.env.LELLA_OPENHUMAN_BINARY=process.env.LELLA_OPENHUMAN_BINARY||path.resolve('services/openhuman/target/debug/lella-openhuman');
process.env.LELLA_OPENHUMAN_MODEL='offline-fixture';process.env.OPENAI_API_KEY='offline-fixture';
const {openHumanDecision}=moduleLoader({[path.resolve('lib/agent/usage.ts')]:{recordUsage(){}}})('lib/openhuman/decision.ts');
let calls=0;
const result=await openHumanDecision({system:'Read the observed dropdown. Propose select for Residente.',messages:[{role:'user',content:'Observed select options: Residente, Domiciliato.'}],max_tokens:100,tools:[{name:'browser_action',input_schema:{type:'object',properties:{action:{type:'string'},value:{type:'string'}},required:['action','value'],additionalProperties:false}}]},new AbortController().signal,()=>{},async()=>{
 calls++;return Response.json({id:'offline-1',object:'chat.completion',created:1,model:'offline-fixture',choices:[{index:0,message:{role:'assistant',content:JSON.stringify({action:'select',value:'Residente'})},finish_reason:'stop'}],usage:{prompt_tokens:10,completion_tokens:8,total_tokens:18}});
});
assert.equal(calls,1);assert.equal(result.content[0].input.value,'Residente');
console.log('PASS: compiled OpenHuman runtime → fixture provider → validated browser proposal. No browser action or paid model call.');
