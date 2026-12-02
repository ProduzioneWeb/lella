import type {LLMClient,LLMRequest,LLMResult} from './llm';
import {recordUsage} from './usage';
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
export class OpenAIClient implements LLMClient{
 readonly capabilities={search:true,fetch:false,vision:true};
 constructor(private transport:typeof fetch=fetch){}
 async complete(input:LLMRequest,signal:AbortSignal):Promise<LLMResult>{
  const model=process.env.OPENAI_CHAT_MODEL||process.env.OPENAI_BROWSER_MODEL;
  if(!process.env.OPENAI_API_KEY||!model)throw Error('Configura OPENAI_API_KEY e OPENAI_CHAT_MODEL sul server.');
  const functions=(input.tools as any[]).filter(t=>t.input_schema);
  const search=(input.tools as any[]).some(t=>t.name==='web_search'||t.name==='web_fetch');
  const choice=input.tool_choice as any;
  const response=await this.transport('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},signal,body:JSON.stringify({model,store:false,instructions:input.system+'\nUse web_search for public search and page inspection; web_fetch is not a separate tool with this provider.',input:responsesInput(input.messages),tools:[...functions.map(t=>({type:'function',name:t.name,description:t.description,parameters:t.input_schema,strict:false})),...(search?[{type:'web_search'}]:[])],tool_choice:choice?.type==='tool'?{type:'function',name:choice.name}:choice?.type==='any'?'required':'auto',parallel_tool_calls:false,max_output_tokens:input.max_tokens,...(search?{include:['web_search_call.action.sources']}: {})})});
  const data=await response.json().catch(()=>null);
  if(!response.ok)throw Error(`OpenAI API unavailable (HTTP ${response.status}). Check server configuration and credit.`);
  recordUsage(model,data?.usage,input.usageContext);
  if(data?.status!=='completed')throw Error('OpenAI response incomplete; no action executed.');
  const content:any[]=[],sources=new Set<string>();
  for(const item of data.output||[]){
   if(item.type==='function_call'){
    if(!functions.some(t=>t.name===item.name))throw Error('OpenAI returned an unavailable tool');
    let args;try{args=JSON.parse(item.arguments);}catch{throw Error('Invalid OpenAI function arguments');}
    content.push({type:'tool_use',id:item.call_id,name:item.name,input:args});
   }else if(item.type==='message')for(const part of item.content||[]){if(part.type==='output_text'){content.push({type:'text',text:part.text});for(const a of part.annotations||[])if(a.type==='url_citation')sources.add(a.url);}}
   else if(item.type==='web_search_call'){
    content.push({type:'server_tool_use',id:item.id,name:'web_search',input:{}});
    for(const s of item.action?.sources||[])if(s.url)sources.add(s.url);
   }
  }
  if(content.filter(b=>b.type==='tool_use').length>1)throw Error('OpenAI returned multiple actions; none executed.');
  const retrievedSources=[...sources].filter(url=>{try{return ['https:','http:'].includes(new URL(url).protocol);}catch{return false;}});
  return {content,usage:data.usage,retrievedSources};
 }
}
