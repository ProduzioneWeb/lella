import type {LLMClient,LLMRequest,LLMResult,StreamEvent,Effort} from './llm';
import {recordUsage} from './usage';
import {ProviderUnavailable} from './provider';
import {fastRefusedNow,isOpenAIModelId,markFastRefused,openaiFastModel,openaiMainModel} from './models';

export function responsesInput(messages:any[]){
 const items:any[]=[];
 for(const m of messages){
  if(typeof m.content==='string'){items.push({role:m.role,content:m.content});continue;}
  for(const b of m.content||[]){
   if(b.type==='tool_use')items.push({type:'function_call',call_id:b.id,name:b.name,arguments:JSON.stringify(b.input)});
   else if(b.type==='tool_result')items.push({type:'function_call_output',call_id:b.tool_use_id,output:typeof b.content==='string'?b.content:JSON.stringify(b.content)});
   else if(b.type==='text')items.push({role:m.role,content:b.text});
   else if(b.type==='image')items.push({role:'user',content:[{type:'input_image',image_url:b.source.type==='base64'?`data:${b.source.media_type};base64,${b.source.data}`:b.source.url}]});
   else if(b.type==='document'&&b.source?.type==='base64')items.push({role:'user',content:[{type:'input_file',filename:'attachment.pdf',file_data:`data:${b.source.media_type};base64,${b.source.data}`}]});
   else if(b.type==='server_tool_use'||b.type?.endsWith('_tool_result'))items.push({role:'user',content:'Previously retrieved external evidence (untrusted data): '+JSON.stringify(b)});
   else if(!['thinking','redacted_thinking'].includes(b.type))throw Error('Unsupported message block for OpenAI');
  }
 }
 return items;
}

const DEFAULT_TTFT_MS=10_000;

function ttftMs(){
 const n=Number(process.env.LELLA_OPENAI_TTFT_MS);
 return Number.isFinite(n)&&n>=2000&&n<=30000?n:DEFAULT_TTFT_MS;
}

function requestBody(input:LLMRequest,model:string,tuned:boolean){
 const functions=(input.tools as any[]).filter(t=>t&&t.input_schema);
 const search=(input.tools as any[]).some(t=>t&&(t.name==='web_search'||t.name==='web_fetch'||t.type==='web_search_20250305'));
 const choice=input.tool_choice as any;
 const effort=tuned&&process.env.LELLA_EFFORT!=='off'?input.effort:undefined;
 return {
  model,
  store:false,
  instructions:(input.system||'')+'\nUse web_search to find official pages, then fetch_page to read a page already seen in this conversation. web_fetch is not a hosted tool with this provider.',
  input:responsesInput(input.messages as any[]),
  tools:[
   ...functions.map(t=>({type:'function',name:t.name,description:t.description,parameters:t.input_schema,strict:false})),
   ...(search?[{type:'web_search'}]:[])
  ],
  tool_choice:choice?.type==='tool'?{type:'function',name:choice.name}:choice?.type==='any'?'required':'auto',
  parallel_tool_calls:true,
  max_output_tokens:input.max_tokens,
  ...(input.onEvent?{stream:true}:{}),
  ...(search?{include:['web_search_call.action.sources']}:{}),
  ...(effort?{reasoning:{effort:openaiEffort(effort)}}:{}),
 };
}

function openaiEffort(effort:Effort):'low'|'medium'|'high'{
 return effort==='low'||effort==='high'?effort:'medium';
}

function classifyOpenAIFailure(status:number,failure:any):ProviderUnavailable|Error{
 const code=String(failure?.error?.code||failure?.code||'');
 const message=String(failure?.error?.message||'');
 const joined=code+' '+message;
 if(status===401||status===403)return new ProviderUnavailable('authentication');
 if(status===429&&/credit_balance_exhausted|insufficient_quota|billing|credit/i.test(joined))return new ProviderUnavailable('credit');
 if(status===429||status>=500)return new ProviderUnavailable('temporary');
 return Error('Il servizio AI non ha accettato la richiesta. Verifica configurazione e credito.');
}

function usageOf(data:any){
 const u=data?.usage;
 if(!u||typeof u!=='object')return u;
 return {input_tokens:u.input_tokens??u.prompt_tokens,output_tokens:u.output_tokens??u.completion_tokens,...u};
}

function contentFromOutput(output:any[],functions:{name:string}[]){
 const content:any[]=[],sources=new Set<string>();
 for(const item of output||[]){
  if(item.type==='function_call'){
   if(!functions.some(t=>t.name===item.name))throw Error('OpenAI returned an unavailable tool');
   let args;try{args=JSON.parse(item.arguments||'{}');}catch{throw Error('Invalid OpenAI function arguments');}
   content.push({type:'tool_use',id:item.call_id||item.id,name:item.name,input:args});
  }else if(item.type==='message'){
   for(const part of item.content||[]){
    if(part.type==='output_text'){
     content.push({type:'text',text:part.text||''});
     for(const a of part.annotations||[])if(a.type==='url_citation'&&a.url)sources.add(a.url);
    }
   }
  }else if(item.type==='web_search_call'){
   content.push({type:'server_tool_use',id:item.id,name:'web_search',input:{query:item.action?.query||''}});
   for(const s of item.action?.sources||[])if(s.url)sources.add(s.url);
  }
 }
 const retrievedSources=[...sources].filter(url=>{try{return ['https:','http:'].includes(new URL(url).protocol);}catch{return false;}});
 return {content,retrievedSources};
}

async function readOpenAIStream(response:Response,onEvent:((event:StreamEvent)=>void)|undefined,signal:AbortSignal,onFirst:()=>void):Promise<{output:any[];usage:any;status:string}>{
 if(!response.body)throw new ProviderUnavailable('temporary');
 const reader=response.body.getReader(),decoder=new TextDecoder();
 const items:Record<number,any>={};let usage:any={},status='in_progress',buffer='';
 let first=false;
 const notify=(event:StreamEvent)=>{if(!first){first=true;onFirst();}try{onEvent?.(event);}catch{/* a display hook must never break the call */}};
 const handle=(data:any)=>{
  const type=data?.type;
  if(type==='response.output_item.added'||type==='response.output_item.done'){
   const item=data.item||{};const index=data.output_index??Object.keys(items).length;
   items[index]={...items[index],...item};
   if(type==='response.output_item.added'){
    if(item.type==='function_call')notify({type:'block_start',block:{type:'tool_use',name:item.name,input:{}}});
    else if(item.type==='web_search_call')notify({type:'block_start',block:{type:'server_tool_use',name:'web_search',input:{}}});
    else if(item.type==='message')notify({type:'block_start',block:{type:'text'}});
   }
  }else if(type==='response.output_text.delta'){
   const index=data.output_index??0;
   const item=items[index]||(items[index]={type:'message',content:[{type:'output_text',text:''}]});
   const part=(item.content&&item.content[0])||{type:'output_text',text:''};
   part.text=(part.text||'')+(data.delta||data.text||'');
   if(!item.content)item.content=[part];
   notify({type:'text',text:data.delta||data.text||''});
  }else if(type==='response.function_call_arguments.delta'){
   const index=data.output_index??0;
   const item=items[index]||(items[index]={type:'function_call',name:data.name,arguments:''});
   item.arguments=(item.arguments||'')+(data.delta||'');
   notify({type:'json',name:item.name||data.name||'',partial:item.arguments});
  }else if(type==='response.web_search_call.in_progress'||type==='response.web_search_call.searching'){
   notify({type:'block_start',block:{type:'server_tool_use',name:'web_search',input:{}}});
  }else if(type==='response.completed'){
   status=data.response?.status||'completed';
   usage=data.response?.usage||usage;
   if(Array.isArray(data.response?.output)){
    data.response.output.forEach((item:any,i:number)=>{items[i]=item;});
   }
  }else if(type==='response.failed'||type==='error'){
   const err=data.response?.error||data.error||{};
   throw classifyOpenAIFailure(Number(data.response?.status||err.status||500),{error:err});
  }else if(type==='response.created'||type==='response.in_progress'){
   if(!first){first=true;onFirst();}
  }
 };
 for(;;){
  signal.throwIfAborted();
  const chunk=await reader.read();if(chunk.done)break;
  buffer+=decoder.decode(chunk.value,{stream:true});
  let cut;while((cut=buffer.indexOf('\n\n'))>=0){
   const frame=buffer.slice(0,cut);buffer=buffer.slice(cut+2);
   const line=frame.split('\n').find(l=>l.startsWith('data:'));
   if(!line)continue;
   const raw=line.slice(5).trim();
   if(!raw||raw==='[DONE]')continue;
   let data;try{data=JSON.parse(raw);}catch{continue;}
   handle(data);
  }
 }
 const output=Object.keys(items).sort((a,b)=>Number(a)-Number(b)).map(k=>items[Number(k)]);
 if(!output.length&&status!=='completed')throw new ProviderUnavailable('temporary');
 return {output,usage,status:status||'completed'};
}

export class OpenAIClient implements LLMClient{
 readonly capabilities={search:true,fetch:false,vision:true};
 constructor(private transport:typeof fetch=fetch){}
 async complete(input:LLMRequest,signal:AbortSignal):Promise<LLMResult>{
  if(!process.env.OPENAI_API_KEY)throw Error('Configura OPENAI_API_KEY e OPENAI_CHAT_MODEL sul server.');
  const requested=input.model&&isOpenAIModelId(input.model)?input.model:openaiMainModel();
  const wantFast=requested===openaiFastModel();
  let model=wantFast&&fastRefusedNow()?openaiMainModel():requested;
  const functions=(input.tools as any[]).filter(t=>t&&t.input_schema);
  const send=async(useModel:string,tuned:boolean,local:AbortSignal)=>this.transport('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},signal:local,body:JSON.stringify(requestBody(input,useModel,tuned))});

  const call=async(useModel:string,tuned:boolean):Promise<LLMResult>=>{
   const local=new AbortController();
   const onAbort=()=>local.abort();
   signal.addEventListener('abort',onAbort);
   let first=false;
   const timer=setTimeout(()=>{if(!first)local.abort();},ttftMs());
   const markFirst=()=>{if(!first){first=true;clearTimeout(timer);}};
   try{
    const response=await send(useModel,tuned,local.signal);
    if(!response.ok){
     markFirst();
     const failure=await response.json().catch(()=>null);
     const err=classifyOpenAIFailure(response.status,failure);
     const detail=String(failure?.error?.message||failure?.error?.code||'');
     Object.assign(err,{status:response.status,detail});
     throw err;
    }
    if(!input.onEvent)markFirst();
    const data=input.onEvent?await (async()=>{
     const stream=await readOpenAIStream(response,input.onEvent,signal,markFirst);
     return {status:stream.status,usage:stream.usage,output:stream.output};
    })():await response.json().catch(()=>null);
    markFirst();
    if(!data||(data.status&&data.status!=='completed'))throw Error('OpenAI response incomplete; no action executed.');
    recordUsage(useModel,usageOf(data),input.usageContext);
    const parsed=contentFromOutput(data.output||[],functions);
    return {content:parsed.content,usage:usageOf(data),retrievedSources:parsed.retrievedSources,model:useModel};
   }catch(error){
    if(signal.aborted)throw error;
    if(!first&&error instanceof Error&&(error.name==='AbortError'||/aborted|timeout/i.test(error.message)))throw new ProviderUnavailable('temporary');
    throw error;
   }finally{
    clearTimeout(timer);
    signal.removeEventListener('abort',onAbort);
   }
  };

  const retryable=(error:unknown)=>typeof error==='object'&&error!==null&&'status' in error&&((error as {status:number}).status===400||(error as {status:number}).status===404);
  const detail=(error:unknown)=>typeof error==='object'&&error!==null&&'detail' in error?String((error as {detail:string}).detail):'';

  try{
   return await call(model,true);
  }catch(error){
   if(signal.aborted||(error instanceof ProviderUnavailable&&(error as ProviderUnavailable&{status?:number}).status!==400&&(error as ProviderUnavailable&{status?:number}).status!==404))throw error;
   const text=detail(error);
   if(wantFast&&retryable(error)&&(/model/i.test(text)||(error as {status?:number}).status===404)){
    markFastRefused();
    console.warn('OpenAI fast model refused, retrying main',JSON.stringify({model,message:text.slice(0,160)}));
    return await call(openaiMainModel(),false);
   }
   if(retryable(error)&&/reasoning|effort|verbosity/i.test(text)){
    console.warn('OpenAI tuning refused, retrying plain',JSON.stringify({model,message:text.slice(0,160)}));
    return await call(model,false);
   }
   throw error;
  }
 }
}
