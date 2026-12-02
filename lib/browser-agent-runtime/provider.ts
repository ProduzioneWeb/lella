import {openHumanConfig,openHumanDecision} from '../openhuman/decision';
import {llm,type LLMRequest,type LLMResult} from '../agent/llm';
import {recordUsage} from '../agent/usage';
export class BrowserProviderError extends Error{constructor(public status:number,code:string){super(`OpenAI browser API HTTP ${status}${code?' ('+code+')':''}`);}}
export type BrowserProvider='anthropic'|'openai'|'openhuman';
export function configuredBrowserProvider():BrowserProvider{
 const value=process.env.LELLA_BROWSER_AGENT_PROVIDER||'anthropic';
 if(value!=='anthropic'&&value!=='openai'&&value!=='openhuman')throw Error('Unsupported browser agent provider');return value;
}
export function assertBrowserProvider(provider:BrowserProvider){if(provider==='openhuman'){openHumanConfig();return;}if(provider==='openai'&&(!process.env.OPENAI_API_KEY||!process.env.OPENAI_BROWSER_MODEL))throw Error('Configura OPENAI_API_KEY e OPENAI_BROWSER_MODEL sul server per il browser OpenAI.');}
/** Responses function tools: the model proposes one action, the existing executor authorizes it. */
export async function browserDecision(provider:BrowserProvider,input:LLMRequest,signal:AbortSignal,onUsage:(input:number,output:number)=>void=()=>{},transport:typeof fetch=fetch):Promise<LLMResult>{
 if(provider==='openhuman')return openHumanDecision(input,signal,onUsage,transport);
 if(provider==='anthropic'){const result=await llm.complete(input,signal);const usage=(result as LLMResult&{usage?:{input_tokens?:number;output_tokens?:number;cache_creation_input_tokens?:number;cache_read_input_tokens?:number}}).usage;onUsage((usage?.input_tokens||0)+(usage?.cache_creation_input_tokens||0)+(usage?.cache_read_input_tokens||0),usage?.output_tokens||0);return result;}
 assertBrowserProvider(provider);
 const tools=input.tools as {name:string;description:string;input_schema:unknown}[];
 const items=(input.messages as {role:string;content:any}[]).map(m=>({role:m.role,content:typeof m.content==='string'?m.content:m.content.map((b:any)=>b.type==='image'?{type:'input_image',image_url:`data:${b.source.media_type};base64,${b.source.data}`,detail:'auto'}:{type:'input_text',text:b.text})}));
 const response=await transport('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_BROWSER_MODEL,store:false,instructions:input.system,input:items,tools:tools.map(t=>({type:'function',name:t.name,description:t.description,parameters:t.input_schema,strict:false})),tool_choice:{type:'function',name:tools[0].name},parallel_tool_calls:false,max_output_tokens:input.max_tokens}),signal});
 const data=await response.json().catch(()=>null);
 if(!response.ok){throw new BrowserProviderError(response.status,typeof data?.error?.code==='string'&&/^[a-z_]+$/.test(data.error.code)?data.error.code:'');}
 recordUsage(process.env.OPENAI_BROWSER_MODEL!,data.usage,input.usageContext);onUsage(data?.usage?.input_tokens||0,data?.usage?.output_tokens||0);
 if(data.status!=='completed')throw Error('OpenAI browser response incomplete; no action executed');
 const calls=data.output?.filter((b:any)=>b.type==='function_call');if(calls?.length!==1||calls[0].name!==tools[0].name)throw Error('OpenAI browser returned no single permitted action');
 let action;try{action=JSON.parse(calls[0].arguments);}catch{throw Error('OpenAI browser action invalid');}
 return {content:[{type:'tool_use',name:calls[0].name,id:calls[0].call_id,input:action}]};
}
