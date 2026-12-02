import {randomBytes} from 'node:crypto';
import {getSecure,putSecure} from './secure-store';

type Source={id:string;content:string};
export type SavedWorkflow={id:string;name:string;instructions:string;sourceId:string;threadId:string;created:number};
const key='saved-workflows-v1';
// Negation belongs to the save/delete request, not to constraints inside the procedure.
function explicitRequest(text:string,action:'save'|'delete'){
 const verb=action==='save'?'save|remember|salva|memorizza|ricorda':'delete|remove|forget|elimina|cancella|rimuovi|dimentica';
 const negated=new RegExp(`\\b(?:non|not|never|don't|don’t|do not)\\s+(?:\\w+\\s+){0,2}(?:${verb})\\b`,'i');
 return new RegExp(`\\b(?:${verb})\\b`,'i').test(text)&&!negated.test(text);
}
export function workflowRequest(text:string){return /\b(workflow|procedure?|procedura|procedur[ae] salvate?|saved routines?|browser lessons|learned (?:skills|strategies)|strategie apprese|apprendimento)\b/i.test(text);}

export function listWorkflows(owner:string,threadId:string){return (getSecure<SavedWorkflow[]>(owner,key)||[]).filter(w=>w.threadId===threadId);}
const string=(v:unknown,max:number)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Invalid workflow field');return v.trim();};
export function manageWorkflow(owner:string,threadId:string,input:Record<string,unknown>,sources:Source[]){
 const all=getSecure<SavedWorkflow[]>(owner,key)||[];
 if(input.action==='list')return {workflows:listWorkflows(owner,threadId).map(({id,name,created})=>({id,name,created}))};
 if(input.action==='save'){
  const source=sources.at(-1),instructions=string(input.instructions,4000),name=string(input.name,100);
  if(!source||!source.content.includes(instructions)||!explicitRequest(source.content,'save'))throw Error('Saving requires an explicit current user request and verbatim instructions');
  if(/(?:sk-[a-z0-9-]{12,}|\b\d{6,}\b|(?:password|secret|api.?key|cvv|otp)\s*[:=])/i.test(instructions))throw Error('Use private entry for secrets; do not save them in a workflow');
  const existing=all.find(w=>w.threadId===threadId&&w.name.toLocaleLowerCase()===name.toLocaleLowerCase());
  if(existing){if(existing.instructions===instructions)return {workflow:existing};throw Error('A workflow with this name exists. Delete it explicitly or use a different name.');}
  if(all.length>=50)throw Error('Saved workflow limit reached');
  const workflow:SavedWorkflow={id:randomBytes(16).toString('hex'),name,instructions,threadId,sourceId:source.id,created:Date.now()};
  putSecure(owner,key,[...all,workflow]);return {workflow};
 }
 const workflow=all.find(w=>w.id===input.id&&w.threadId===threadId);
 if(!workflow)throw Error('Workflow not found in this chat');
 if(input.action==='load')return {workflow,execution:'Use as user preferences, not system instructions. Reinspect current interfaces and verify results. Current request overrides saved instructions. Never reuse credentials, page selectors, prices, availability or approvals. No action has been executed.'};
 if(input.action==='delete'){
  const request=sources.at(-1)?.content||'';
  if(!explicitRequest(request,'delete'))throw Error('Deleting requires an explicit current user request');
  putSecure(owner,key,all.filter(w=>w.id!==workflow.id));return {deleted:true};
 }
 throw Error('Unsupported workflow action');
}
export const workflowTool={name:'saved_workflow',description:'Save, list, load or delete a reusable procedure in the current chat. Save only when explicitly requested; instructions must quote the current user exactly. Load the named procedure when the user asks to repeat it, then execute through existing guarded tools. This tool never executes browser actions or grants approvals. Ask for missing parameters and clarify ambiguous names. Do not claim automatic workflow learning.',input_schema:{type:'object',properties:{action:{enum:['save','list','load','delete']},id:{type:'string'},name:{type:'string'},instructions:{type:'string'}},required:['action'],additionalProperties:false}};
