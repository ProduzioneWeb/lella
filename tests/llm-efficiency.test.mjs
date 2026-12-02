import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';import {moduleLoader} from './server-module-loader.mjs';
const records=[];const load=moduleLoader({[path.resolve('lib/agent/usage.ts')]:{recordUsage:(...args)=>records.push(args)}});
const {AnthropicClient}=load('lib/agent/llm.ts'),{shouldUseScreenshot}=load('lib/agent/vision-policy.ts');
test('cache stable prefix without changing dynamic context or leaking instrumentation to API',async()=>{
 const oldKey=process.env.ANTHROPIC_API_KEY;process.env.ANTHROPIC_API_KEY='test-only';let sent;
 try{const client=new AnthropicClient(async(_url,options)=>{sent=JSON.parse(options.body);return new Response(JSON.stringify({content:[],usage:{input_tokens:10,output_tokens:5,cache_read_input_tokens:100}}));});
 await client.complete({model:'fixture-model',max_tokens:20,system:'stable\nchanging',cachePrefix:'stable',usageContext:{kind:'browser',taskId:'fixture'},tools:[],tool_choice:{type:'auto'},messages:[]},new AbortController().signal);
 assert.deepEqual(sent.system,[{type:'text',text:'stable',cache_control:{type:'ephemeral'}},{type:'text',text:'\nchanging'}]);assert.equal(sent.usageContext,undefined);assert.equal(sent.cachePrefix,undefined);assert.equal(sent.model,'fixture-model');assert.equal(records.at(-1)[1].cache_read_input_tokens,100);
 }finally{if(oldKey===undefined)delete process.env.ANTHROPIC_API_KEY;else process.env.ANTHROPIC_API_KEY=oldKey;}
});
test('vision saves images on readable steps but retains recovery checkpoints',()=>{
 const readable={step:1,text:'A readable page with available named controls. '.repeat(10),elementCount:8,lastError:'',previousExpectation:'Open service'};
 assert.equal(shouldUseScreenshot(readable),false);
 for(const patch of [{step:0},{step:4},{lastError:'failed'},{elementCount:0},{text:''},{previousExpectation:'Scroll to the next section'}])assert.equal(shouldUseScreenshot({...readable,...patch}),true);
});
