import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';import {moduleLoader} from './server-module-loader.mjs';
const load=moduleLoader({[path.resolve('lib/agent/usage.ts')]:{recordUsage(){}}});
const {RoutedClient,ProviderUnavailable,AnthropicClient}=load('lib/agent/llm.ts');const {OpenAIClient,responsesInput}=load('lib/agent/openai-client.ts');
process.env.OPENAI_API_KEY='fixture';process.env.OPENAI_CHAT_MODEL='fixture-model';process.env.ANTHROPIC_API_KEY='fixture';process.env.LELLA_CHAT_PROVIDER='auto';
const input={max_tokens:100,system:'test',tools:[{name:'act',input_schema:{type:'object'}}],tool_choice:{type:'tool',name:'act'},messages:[{role:'user',content:'test'}]};
test('explicit credit error falls back once and cooldown skips exhausted provider',async()=>{let a=0,o=0;const client=new RoutedClient({complete:async()=>{a++;throw new ProviderUnavailable('credit');}},{complete:async()=>{o++;return {content:[]};}});await client.complete(input,new AbortController().signal);await client.complete(input,new AbortController().signal);assert.equal(a,1);assert.equal(o,2);});
test('ambiguous transport error does not trigger fallback',async()=>{let fallback=0;const client=new RoutedClient({complete:async()=>{throw Error('network');}},{complete:async()=>{fallback++;}});await assert.rejects(client.complete(input,new AbortController().signal),/network/);assert.equal(fallback,0);});
test('credit API rejection is typed without leaking provider error payload',async()=>{const client=new AnthropicClient(async()=>Response.json({error:{message:'credit balance is too low secret'}},{status:400}));await assert.rejects(client.complete(input,new AbortController().signal),e=>e instanceof ProviderUnavailable&&!e.message.includes('secret'));});
test('tool history conversion preserves call/result identity',()=>{const result=responsesInput([{role:'assistant',content:[{type:'tool_use',id:'one',name:'act',input:{x:1}}]},{role:'user',content:[{type:'tool_result',tool_use_id:'one',content:'done'}]}]);assert.equal(result[0].call_id,result[1].call_id);assert.equal(result[1].type,'function_call_output');});
test('OpenAI returns tool calls and retrieved URLs with server storage disabled',async()=>{const client=new OpenAIClient(async(url,request)=>{const body=JSON.parse(request.body);assert.equal(body.store,false);assert.equal(body.parallel_tool_calls,true);assert.equal(body.model,'fixture-model');return Response.json({status:'completed',usage:{},output:[{type:'web_search_call',id:'search',action:{sources:[{url:'https://example.org'}]}},{type:'function_call',call_id:'one',name:'act',arguments:'{"x":1}'}]});});const out=await client.complete(input,new AbortController().signal);assert.deepEqual(out.retrievedSources,['https://example.org']);assert.equal(out.content.at(-1).input.x,1);});
test('incomplete OpenAI response executes no returned action',async()=>{const client=new OpenAIClient(async()=>Response.json({status:'incomplete',output:[{type:'function_call',name:'act',arguments:'{}'}]}));await assert.rejects(client.complete(input,new AbortController().signal),/incomplete/);});

test('authentication rejection switches provider and suppresses repeated rejected calls',async()=>{let a=0,o=0;const rejected=new AnthropicClient(async()=>{a++;return Response.json({error:{message:'invalid x-api-key secret'}},{status:401});});const client=new RoutedClient(rejected,{complete:async()=>{o++;return {content:[]};}});await client.complete(input,new AbortController().signal);await client.complete(input,new AbortController().signal);assert.equal(a,1);assert.equal(o,2);});
test('invalid request does not silently switch providers',async()=>{let o=0;const client=new RoutedClient(new AnthropicClient(async()=>Response.json({error:{message:'bad schema'}},{status:400})),{complete:async()=>{o++;return {content:[]};}});await assert.rejects(client.complete(input,new AbortController().signal));assert.equal(o,0);});

function withProvider(value,fn){const prior=process.env.LELLA_CHAT_PROVIDER;process.env.LELLA_CHAT_PROVIDER=value;return Promise.resolve().then(fn).finally(()=>{if(prior===undefined)delete process.env.LELLA_CHAT_PROVIDER;else process.env.LELLA_CHAT_PROVIDER=prior;});}

test('OpenAI primary falls back to Anthropic on credit exhaustion and later requests skip the failed provider',()=>withProvider('openai',async()=>{
 let a=0,o=0;
 const client=new RoutedClient({complete:async()=>{a++;return {content:[{type:'text',text:'ok'}],model:'claude-sonnet-5-5'};}},{complete:async()=>{o++;throw new ProviderUnavailable('credit');}});
 const first=await client.complete(input,new AbortController().signal);
 const second=await client.complete(input,new AbortController().signal);
 assert.equal(first.content[0].text,'ok');assert.equal(o,1);assert.equal(a,2);
}));

test('OpenAI 429, 5xx and quota errors are typed outages that switch provider',()=>withProvider('openai',async()=>{
 for(const payload of [
  {status:429,body:{error:{code:'insufficient_quota',message:'You exceeded your current quota'}}},
  {status:429,body:{error:{code:'credit_balance_exhausted',message:'You have no credits remaining'}}},
  {status:503,body:{error:{message:'unavailable'}}},
 ]){
  let a=0;
  const openai=new OpenAIClient(async()=>Response.json(payload.body,{status:payload.status}));
  const client=new RoutedClient({complete:async()=>{a++;return {content:[{type:'text',text:'fallback'}],model:'claude-haiku-5-5'};}},openai);
  const out=await client.complete(input,new AbortController().signal);
  assert.equal(out.content[0].text,'fallback',payload.status);assert.equal(a,1);
 }
}));

test('OpenAI first-token timeout falls back without a user-visible provider error',()=>withProvider('openai',async()=>{
 const prior=process.env.LELLA_OPENAI_TTFT_MS;process.env.LELLA_OPENAI_TTFT_MS='2000';
 try{
  let a=0;
  const openai=new OpenAIClient(async(_url,init)=>{
   await new Promise((resolve,reject)=>{
    const t=setTimeout(resolve,20_000);
    init.signal.addEventListener('abort',()=>{clearTimeout(t);const e=new Error('aborted');e.name='AbortError';reject(e);});
   });
   return Response.json({status:'completed',output:[]});
  });
  const client=new RoutedClient({complete:async(req)=>{a++;assert.match(String(req.model||''),/claude/);return {content:[{type:'text',text:'ok'}],model:'claude-sonnet-5-5'};}},openai);
  const started=Date.now();
  const out=await client.complete({...input,onEvent(){}},new AbortController().signal);
  assert.equal(out.content[0].text,'ok');assert.equal(a,1);assert.ok(Date.now()-started<8000);
 }finally{if(prior===undefined)delete process.env.LELLA_OPENAI_TTFT_MS;else process.env.LELLA_OPENAI_TTFT_MS=prior;}
}));

test('OpenAI success path streams text and accepts several tool calls including fetch_page',()=>withProvider('openai',async()=>{
 const events=[];
 const completed={status:'completed',usage:{input_tokens:10,output_tokens:4},output:[
  {type:'function_call',call_id:'p1',name:'prepare_turn',arguments:'{"x":1}'},
  {type:'function_call',call_id:'f1',name:'fetch_page',arguments:'{"url":"https://example.org"}'},
  {type:'message',content:[{type:'output_text',text:'Ciao'}]}
 ]};
 const frames=[
  {type:'response.output_item.added',output_index:0,item:{type:'function_call',call_id:'p1',name:'prepare_turn',arguments:''}},
  {type:'response.function_call_arguments.delta',output_index:0,delta:'{"x":1}'},
  {type:'response.output_item.added',output_index:1,item:{type:'function_call',call_id:'f1',name:'fetch_page',arguments:''}},
  {type:'response.function_call_arguments.delta',output_index:1,delta:'{"url":"https://example.org"}'},
  {type:'response.output_item.added',output_index:2,item:{type:'message',content:[{type:'output_text',text:''}]}},
  {type:'response.output_text.delta',output_index:2,delta:'Ciao'},
  {type:'response.completed',response:completed}
 ];
 const body=frames.map(f=>'data: '+JSON.stringify(f)+'\n\n').join('');
 const client=new OpenAIClient(async(url,request)=>{
  const payload=JSON.parse(request.body);
  assert.equal(payload.model,'gpt-6-luna');
  assert.equal(payload.stream,true);
  assert.equal(payload.store,false);
  assert.ok(payload.tools.some(t=>t.name==='fetch_page'));
  assert.ok(payload.tools.some(t=>t.type==='web_search'));
  return new Response(body,{status:200,headers:{'Content-Type':'text/event-stream'}});
 });
 const tools=[{name:'prepare_turn',input_schema:{type:'object'}},{name:'fetch_page',input_schema:{type:'object'}},{name:'web_search',input_schema:{type:'object'}}];
 const out=await client.complete({...input,model:'gpt-6-luna',tools,onEvent:e=>events.push(e)},new AbortController().signal);
 assert.equal(out.model,'gpt-6-luna');
 assert.equal(out.content.filter(b=>b.type==='tool_use').length,2);
 assert.equal(out.content.find(b=>b.name==='fetch_page').input.url,'https://example.org');
 assert.equal(out.content.some(b=>b.type==='text'&&b.text==='Ciao'),true);
 assert.ok(events.some(e=>e.type==='text'&&e.text==='Ciao'));
 assert.ok(events.some(e=>e.type==='block_start'&&e.block.name==='fetch_page'));
 assert.ok(events.some(e=>e.type==='json'&&e.name==='fetch_page'&&e.partial.includes('example.org')));
}));

test('fallback remaps an OpenAI fast model to the Anthropic fast model',()=>withProvider('openai',async()=>{
 const client=new RoutedClient({complete:async(req)=>{assert.equal(req.model,'claude-haiku-5-5');return {content:[{type:'text',text:'ok'}],model:req.model};}},{complete:async()=>{throw new ProviderUnavailable('temporary');}});
 const out=await client.complete({...input,model:'gpt-6-luna'},new AbortController().signal);
 assert.equal(out.model,'claude-haiku-5-5');
}));
