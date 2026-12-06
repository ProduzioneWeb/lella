import {OpenAIClient} from './openai-client';
import {recordUsage,type UsageContext} from './usage';
import {mainModel,fastModel,markFastRefused,fastRefusedNow,openaiConfigured,anthropicConfigured,chatProvider,remapToAnthropic,remapToOpenAI,isOpenAIModelId} from './models';
import {ProviderUnavailable} from './provider';
export {ProviderUnavailable} from './provider';
/** Provider boundary shared by orchestration and browser workers. Wire blocks remain Anthropic-compatible. */
/** Incremental notices from a streamed model call. The final LLMResult is still the complete, ordinary response. */
export type StreamEvent={type:'block_start';block:{type:string;name?:string;input?:unknown}}|{type:'text';text:string}|{type:'json';name:string;partial:string};
export type Effort='low'|'medium'|'high';
export type LLMRequest={usageContext?:UsageContext;cachePrefix?:string;model?:string;effort?:Effort;thinking?:{type:'disabled'|'between_tools'|'adaptive'};onEvent?:(event:StreamEvent)=>void;max_tokens:number;system:string;tools:unknown[];tool_choice:unknown;messages:unknown[]};
export type LLMResult={content:any[];stop_reason?:string;usage?:any;retrievedSources?:string[];model?:string};
export interface LLMClient {readonly capabilities:{search:boolean;fetch:boolean;vision:boolean};complete(input:LLMRequest,signal:AbortSignal):Promise<LLMResult>}
/** Reads an Anthropic SSE stream into the same content blocks a non-streaming call returns. */
async function readAnthropicStream(response:Response,onEvent:((event:StreamEvent)=>void)|undefined,signal:AbortSignal):Promise<LLMResult>{
 if(!response.body)throw new ProviderUnavailable('temporary');
 const reader=response.body.getReader(),decoder=new TextDecoder();
 const blocks:any[]=[];const raw:Record<number,string>={};let usage:any={},stop:string|undefined,buffer='';
 const notify=(event:StreamEvent)=>{try{onEvent?.(event);}catch{/* a display hook must never break the call */}};
 const handle=(data:any)=>{
  switch(data.type){
   case'message_start':usage={...(data.message?.usage||{})};break;
   case'content_block_start':{const b={...data.content_block};if(b.type==='text'&&b.text===undefined)b.text='';if(b.type==='thinking'){b.thinking=b.thinking||'';b.signature=b.signature||'';}if(b.type==='tool_use'||b.type==='server_tool_use')raw[data.index]='';blocks[data.index]=b;notify({type:'block_start',block:{type:b.type,name:b.name,input:b.input}});break;}
   case'content_block_delta':{const b=blocks[data.index],d=data.delta||{};if(!b)break;
    if(d.type==='text_delta'){b.text+=d.text;notify({type:'text',text:d.text});}
    else if(d.type==='input_json_delta'){raw[data.index]=(raw[data.index]||'')+d.partial_json;notify({type:'json',name:b.name,partial:raw[data.index]});}
    else if(d.type==='thinking_delta')b.thinking+=d.thinking;
    else if(d.type==='signature_delta')b.signature+=d.signature;
    else if(d.type==='citations_delta')(b.citations||(b.citations=[])).push(d.citation);
    break;}
   case'content_block_stop':{const b=blocks[data.index];if(b&&raw[data.index]!==undefined){const json=raw[data.index];try{b.input=json?JSON.parse(json):{};}catch{b.input={};}delete raw[data.index];}break;}
   case'message_delta':stop=data.delta?.stop_reason||stop;usage={...usage,...(data.usage||{})};break;
   case'error':throw new ProviderUnavailable('temporary');
  }
 };
 for(;;){
  signal.throwIfAborted();
  const chunk=await reader.read();if(chunk.done)break;
  buffer+=decoder.decode(chunk.value,{stream:true});
  let cut;while((cut=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,cut);buffer=buffer.slice(cut+2);const line=frame.split('\n').find(l=>l.startsWith('data:'));if(!line)continue;let data;try{data=JSON.parse(line.slice(5).trim());}catch{continue;}handle(data);}
 }
 const content=blocks.filter(Boolean);
 if(!content.length)throw Error('Risposta del modello non valida');
 return {content,stop_reason:stop,usage};
}
export class AnthropicClient implements LLMClient{
 readonly capabilities={search:true,fetch:true,vision:true};
 constructor(private transport:typeof fetch=fetch){}
 async complete(input:LLMRequest,signal:AbortSignal):Promise<LLMResult>{
  const key=process.env.ANTHROPIC_API_KEY;if(!key)throw Error('Configura ANTHROPIC_API_KEY sul server.');
  const {usageContext,cachePrefix,effort,onEvent,thinking,...wire}=input;
  const requested=input.model||mainModel();
  const fast=requested!==mainModel()&&requested===fastModel();
  // A refused fast model (unknown id, no access) degrades to the main model once and stays degraded.
  let model=fast&&fastRefusedNow()?mainModel():requested;
  const prefix=cachePrefix??input.system;
  const system=process.env.LELLA_PROMPT_CACHE==='off'||!prefix||!input.system.startsWith(prefix)?input.system:[{type:'text',text:prefix,cache_control:{type:'ephemeral'}},...(input.system.length>prefix.length?[{type:'text',text:input.system.slice(prefix.length)}]:[])];
  const send=async(useModel:string,tuned:boolean)=>this.transport('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01',...(process.env.ANTHROPIC_WORKSPACE_ID?{'anthropic-workspace-id':process.env.ANTHROPIC_WORKSPACE_ID}:{})},body:JSON.stringify({...wire,system,model:useModel,...(onEvent?{stream:true}:{}),...(tuned&&process.env.LELLA_EFFORT!=='off'&&effort?{output_config:{effort}}:{}),...(tuned&&thinking?{thinking}:{})}),signal});
  let response=await send(model,true);
  let failure:any=null;
  if(!response.ok){
   failure=await response.json().catch(()=>null);
   const message=String(failure?.error?.message||'');
   if((response.status===400||response.status===404)&&(/effort|output_config|thinking|model|between_tools/i.test(message)||failure?.error?.type==='not_found_error')&&(effort||thinking||model!==mainModel())){
    if(model!==mainModel()&&(/model/i.test(message)||failure?.error?.type==='not_found_error'))markFastRefused();
    console.warn('Anthropic tuning refused, retrying plain',JSON.stringify({model,message:message.slice(0,160)}));
    model=mainModel();response=await send(model,false);failure=response.ok?null:await response.json().catch(()=>null);
   }
  }
  if(!response.ok){
   const data=failure;
   console.warn('Anthropic request rejected',JSON.stringify({status:response.status,type:String(data?.error?.type||'').slice(0,60),message:data?.error?.type==='invalid_request_error'&&!/credit|key|billing/i.test(String(data?.error?.message||''))?String(data?.error?.message||'').slice(0,300):''}));
   if(response.status===401)throw new ProviderUnavailable('authentication');
   if(/credit balance is too low/i.test(String(data?.error?.message||'')))throw new ProviderUnavailable('credit');
   if(response.status===429||response.status>=500)throw new ProviderUnavailable('temporary');
   throw Error(response.status===429?'Limite API raggiunto. Riprova tra poco.':response.status>=500?'Il servizio AI è temporaneamente indisponibile.':'Il servizio AI non ha accettato la richiesta. Verifica configurazione e credito.');
  }
  const data=onEvent?await readAnthropicStream(response,onEvent,signal):await response.json().catch(()=>null);
  recordUsage(model,data?.usage,usageContext);
  if(!Array.isArray(data?.content))throw Error('Risposta del modello non valida');
  return {...data,model};
 }
}
const fallbackOff=()=>process.env.LELLA_PROVIDER_FALLBACK==='off';
const cooldownMs=(reason:ProviderUnavailable['reason'])=>reason==='temporary'?60_000:180_000;
export class RoutedClient implements LLMClient{
 readonly capabilities={search:true,fetch:true,vision:true};
 private anthropicUntil=0;
 private openaiUntil=0;
 constructor(private anthropic:LLMClient=new AnthropicClient(),private openai:LLMClient=new OpenAIClient()){}
 async complete(input:LLMRequest,signal:AbortSignal){
  chatProvider();
  const browser=input.usageContext?.kind==='browser';
  const preferred=browser?(process.env.LELLA_BROWSER_AGENT_PROVIDER||process.env.LELLA_CHAT_PROVIDER||'auto'):(process.env.LELLA_CHAT_PROVIDER||'auto');
  const now=Date.now();
  const sourceModel=input.model||(preferred==='openai'?remapToOpenAI(undefined):remapToAnthropic(undefined));
  const openaiInput={...input,model:isOpenAIModelId(sourceModel)?sourceModel:remapToOpenAI(sourceModel)};
  const anthropicInput={...input,model:isOpenAIModelId(sourceModel)?remapToAnthropic(sourceModel):sourceModel};
  const wantOpenAI=preferred==='openai'||(!anthropicConfigured()&&openaiConfigured())||((preferred==='auto'||preferred==='anthropic')&&openaiConfigured()&&now<this.anthropicUntil);
  if(wantOpenAI&&openaiConfigured()&&now>=this.openaiUntil){
   try{return await this.openai.complete(openaiInput,signal);}
   catch(error){
    if(signal.aborted||!(error instanceof ProviderUnavailable)||!anthropicConfigured()||fallbackOff())throw error;
    this.openaiUntil=now+cooldownMs(error.reason);
    console.warn('Lella provider fallback',JSON.stringify({from:'openai',reason:error.reason,cooldownMs:cooldownMs(error.reason)}));
    return this.anthropic.complete(anthropicInput,signal);
   }
  }
  if(wantOpenAI&&openaiConfigured()&&now<this.openaiUntil&&anthropicConfigured()&&!fallbackOff()){
   return this.anthropic.complete(anthropicInput,signal);
  }
  try{return await this.anthropic.complete(anthropicInput,signal);}
  catch(error){
   if(signal.aborted||!(error instanceof ProviderUnavailable)||!openaiConfigured()||fallbackOff())throw error;
   this.anthropicUntil=now+cooldownMs(error.reason);
   console.warn('Lella provider fallback',JSON.stringify({from:'anthropic',reason:error.reason,cooldownMs:cooldownMs(error.reason)}));
   return this.openai.complete(openaiInput,signal);
  }
 }
}
export const llm:LLMClient=new RoutedClient();
