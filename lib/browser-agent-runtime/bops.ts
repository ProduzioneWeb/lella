// Adapted from OrgoAI/bops lib/server/computer-task.ts (2026-11-04).
// Copyright 2026 Nick Vasilescu and Organic Intelligence, Inc.
// FSL-1.1-ALv2: see third_party/bops/LICENSE. Internal evaluation integration.
import OpenAI from 'openai';
import type {Page} from 'playwright-core';
import {bindVisualClick} from './computer';
import {recordUsage} from '../agent/usage';

/** Bops' native computer-call protocol, adapted to Lella's guarded executor.
 * Never execute a batch against a stale screenshot or send shell commands.
 * Every action returns to the worker for authorization and a fresh observation.
 */
export async function translateComputerCall(page:Page,ids:string[],call:any){
 if(call.pending_safety_checks?.length)return {action:'question',question:'Il browser richiede una verifica di sicurezza prima di continuare.',summary:'È necessaria una verifica di sicurezza.',expectation:'Wait for user review.'};
 const actions=call.actions??(call.action?[call.action]:[]);
 if(actions.length!==1)throw Error('Computer tool must propose one action per fresh observation');
 const a=actions[0];
 if(a.type==='click'){
  const bound=await bindVisualClick(page,ids,{...a,button:a.button??'left'});
  if(bound)return bound;
  throw Error('Computer click does not match a unique current control; use act with an observed element ID');
 }
 if(a.type==='scroll'&&Number.isFinite(a.scroll_y)&&a.scroll_y!==0&&!a.scroll_x)return {action:'scroll',value:a.scroll_y<0?'up':'down',summary:'Scorro la pagina.',expectation:'Inspect newly visible content.'};
 if(a.type==='wait'||a.type==='screenshot')return {action:'wait',summary:'Controllo lo stato della pagina.',expectation:'Inspect a fresh screenshot.'};
 throw Error('Use the guarded act tool for typing, keys, selections and consequential actions');
}

export type BopsConversation={output?:any[];call?:any};

export async function bopsDecision(input:{conversation?:BopsConversation;page:Page;ids:string[];model:string;system:string;tool:any;content:any[];taskId:string},signal:AbortSignal,onUsage:(i:number,o:number)=>void,client:any=new OpenAI({apiKey:process.env.OPENAI_API_KEY})){
 // Bops exposes computer and function tools together. Lella retains its existing
 // DOM tool for secrets-free typing/selects, verified results and approval data.
 const state=input.conversation;
 const latest=input.content.map(b=>b.type==='image'?{type:'input_image',image_url:`data:${b.source.media_type};base64,${b.source.data}`,detail:'original'}:{type:'input_text',text:b.text});
 const continuation:any[]=[];
 if(state?.call){
  continuation.push(...(state.output||[]));
  if(state.call.type==='computer_call'){
   const image=latest.find(b=>b.type==='input_image');
   if(!image)throw Error('Computer continuation requires a current screenshot');
   continuation.push({type:'computer_call_output',call_id:state.call.call_id,output:{type:'computer_screenshot',image_url:image.image_url}});
  }else continuation.push({type:'function_call_output',call_id:state.call.call_id,output:JSON.stringify({observation:latest.filter(b=>b.type==='input_text').map(b=>b.text)})});
 }
 const request:any={model:input.model,store:false,max_output_tokens:1800,
  instructions:input.system+' You also have the native computer tool. Propose exactly ONE action per response. After execution you receive a fresh observation. Use act for typing, dropdown selections, consequential actions (with order details), questions and completion. Never type secrets through computer actions. A failed action may have partially happened: inspect the current observation before retrying.',
  tools:[{type:'computer'},{type:'function',name:'act',description:input.tool.description,parameters:input.tool.input_schema,strict:false}],
  parallel_tool_calls:false,input:[...continuation,{role:'user',content:latest}]
 };
 let response:any;let usedInput=0,usedOutput=0;
 try{
 for(let turn=0;turn<2;turn++){
 response=await client.responses.create(request,{signal});
 recordUsage(input.model,response.usage,{kind:'browser',taskId:input.taskId});usedInput+=response.usage?.input_tokens||0;usedOutput+=response.usage?.output_tokens||0;
 const screenCall=response.output.find((o:any)=>o.type==='computer_call');
 const screenActions=screenCall?.actions??(screenCall?.action?[screenCall.action]:[]);
 if(turn===0&&screenCall&&!screenCall.pending_safety_checks?.length&&screenActions.length===1&&screenActions[0].type==='screenshot'){
 const screenshot=await input.page.screenshot({type:'jpeg',quality:65,mask:input.page.frames().map(f=>f.locator('input,textarea,[contenteditable=true]'))});
 request.input.push(...response.output,{type:'computer_call_output',call_id:screenCall.call_id,output:{type:'computer_screenshot',image_url:'data:image/jpeg;base64,'+screenshot.toString('base64')}});continue;
 }
 break;
 }
 if(response.status!=='completed')throw Error('Computer response incomplete');
 const calls=response.output.filter((o:any)=>o.type==='computer_call'||o.type==='function_call');
 if(calls.length!==1)throw Error('Expected exactly one computer or act call');
 const call=calls[0];
 if(state){state.output=response.output;state.call=call;}
 let action;
 try{action=call.type==='computer_call'?await translateComputerCall(input.page,input.ids,call):call.name==='act'?JSON.parse(call.arguments):null;}catch(error){
 // Return the failure to the same agent on its next observation, never execute unsafe pixels.
 if(!state)throw error;
 action={action:'wait',summary:'Ricontrollo il controllo prima di agire.',expectation:'Previous proposal was NOT executed: '+(error instanceof Error?error.message:'Unsupported action')};
 }
 if(!action)throw Error('Unexpected computer function');
 return {content:[{type:'tool_use',name:'act',input:action}]};
 }finally{onUsage(usedInput,usedOutput);}
}
