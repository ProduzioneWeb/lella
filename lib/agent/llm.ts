import {OpenAIClient} from './openai-client';
import {recordUsage,type UsageContext} from './usage';
/** Provider boundary shared by orchestration and browser workers. Wire blocks remain Anthropic-compatible. */
export type LLMRequest={usageContext?:UsageContext;cachePrefix?:string;model?:string;max_tokens:number;system:string;tools:unknown[];tool_choice:unknown;messages:unknown[]};
export type LLMResult={content:any[];stop_reason?:string;usage?:any;retrievedSources?:string[]};
export interface LLMClient {readonly capabilities:{search:boolean;fetch:boolean;vision:boolean};complete(input:LLMRequest,signal:AbortSignal):Promise<LLMResult>}
export class AnthropicClient implements LLMClient{
 readonly capabilities={search:true,fetch:true,vision:true};
 constructor(private transport:typeof fetch=fetch){}
 async complete(input:LLMRequest,signal:AbortSignal):Promise<LLMResult>{const key=process.env.ANTHROPIC_API_KEY;if(!key)throw Error('Configura ANTHROPIC_API_KEY sul server.');const {usageContext,cachePrefix,...wire}=input;const model=input.model||process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5';const prefix=cachePrefix??input.system;const system=process.env.LELLA_PROMPT_CACHE==='off'||!prefix||!input.system.startsWith(prefix)?input.system:[{type:'text',text:prefix,cache_control:{type:'ephemeral'}},...(input.system.length>prefix.length?[{type:'text',text:input.system.slice(prefix.length)}]:[])];const response=await this.transport('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01',...(process.env.ANTHROPIC_WORKSPACE_ID?{'anthropic-workspace-id':process.env.ANTHROPIC_WORKSPACE_ID}:{})},body:JSON.stringify({...wire,system,model}),signal});const data=await response.json().catch(()=>null);if(!response.ok){console.warn('Anthropic request rejected',JSON.stringify({status:response.status,type:String(data?.error?.type||'').slice(0,60),message:data?.error?.type==='invalid_request_error'&&!/credit|key|billing/i.test(String(data?.error?.message||''))?String(data?.error?.message||'').slice(0,300):''}));if(response.status===401)throw new ProviderUnavailable('authentication');if(/credit balance is too low/i.test(String(data?.error?.message||'')))throw new ProviderUnavailable('credit');if(response.status===429||response.status>=500)throw new ProviderUnavailable('temporary');throw Error(response.status===429?'Limite API raggiunto. Riprova tra poco.':response.status>=500?'Il servizio AI è temporaneamente indisponibile.':'Il servizio AI non ha accettato la richiesta. Verifica configurazione e credito.');}recordUsage(model,data?.usage,usageContext);if(!Array.isArray(data?.content))throw Error('Risposta del modello non valida');return data;}
}
export class ProviderUnavailable extends Error{constructor(public reason:'credit'|'temporary'|'authentication'){super(reason==='authentication'?'Chiave Anthropic non valida.':reason==='credit'?'Credito Anthropic esaurito.':'Anthropic temporaneamente indisponibile.');}}
export class RoutedClient implements LLMClient{
 readonly capabilities={search:true,fetch:true,vision:true};
 private unavailableUntil=0;
 constructor(private anthropic:LLMClient=new AnthropicClient(),private openai:LLMClient=new OpenAIClient()){}
 async complete(input:LLMRequest,signal:AbortSignal){
  const configured=Boolean(process.env.OPENAI_API_KEY&&(process.env.OPENAI_CHAT_MODEL||process.env.OPENAI_BROWSER_MODEL));
  const policy=process.env.LELLA_CHAT_PROVIDER||'auto';
  if(!['auto','anthropic','openai'].includes(policy))throw Error('Invalid LELLA_CHAT_PROVIDER');
  const browser=input.usageContext?.kind==='browser';
  const preferred=browser?process.env.LELLA_BROWSER_AGENT_PROVIDER:policy;
  if(preferred==='openai'||(!process.env.ANTHROPIC_API_KEY&&configured)||(policy==='auto'&&configured&&Date.now()<this.unavailableUntil))return this.openai.complete(input,signal);
  try{return await this.anthropic.complete(input,signal);}catch(error){
   if(signal.aborted||!(error instanceof ProviderUnavailable)||!configured||process.env.LELLA_PROVIDER_FALLBACK==='off')throw error;
   this.unavailableUntil=Date.now()+(error.reason==='temporary'?30000:300000);
   return this.openai.complete(input,signal);
  }
 }
}
export const llm:LLMClient=new RoutedClient();
