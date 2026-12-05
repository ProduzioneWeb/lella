// Hosted storage is reached through the registered secure store (see secure-store.ts);
// no relative imports, so this module can be evaluated standalone in tests.
type HostedStore={getSecure<T>(owner:string,name:string):T|null;putSecure<T>(owner:string,name:string,value:T):void};
const hostedStorage=()=>process.env.LELLA_STORAGE==='supabase';
const hostedStore=()=>{const store=(globalThis as typeof globalThis & {lellaSecureStore?:HostedStore}).lellaSecureStore;if(!store)throw Error('Archivio non disponibile');return store;};
const getSecure=<T,>(owner:string,name:string)=>hostedStore().getSecure<T>(owner,name);
const putSecure=<T,>(owner:string,name:string,value:T)=>hostedStore().putSecure(owner,name,value);
import {createHash,randomBytes} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync,chmodSync} from 'node:fs';
import {join} from 'node:path';
export type Scope={subject:string;place:string;person:string;occasion:string};
export type Memory={id:string;kind:'preference'|'decision'|'project';quote:string;scope:Scope;sourceId:string;inferred:false;created:string};
const sensitive=/password|passwd|secret|api.?key|sk-ant-|bb_live_|\botp\b|verification code|codice di verifica|codice fiscale|passport|passaport|identity document|carta d.identit|credit card|carta di credito|iban|\b\d{6,}\b/i;
const transient=/\b(today|tomorrow|yesterday|oggi|domani|ieri|one.off|una volta|questa volta)\b/i;
const norm=(v:string)=>v.trim().toLocaleLowerCase();
export class MemoryStore{
 constructor(private directory=join(process.cwd(),'.local','agent-memory')){}
 private file(owner:string){return join(this.directory,createHash('sha256').update(owner).digest('hex')+'.json');}
 list(owner:string):Memory[]{if(hostedStorage()){const v=getSecure<Memory[]>(owner,'memories');return Array.isArray(v)?v.slice(-200):[];}try{const records=JSON.parse(readFileSync(this.file(owner),'utf8'));return Array.isArray(records)?records.slice(-200):[];}catch{return [];}}
 forget(owner:string,id:string){
 if(!/^[a-f0-9]{24}$/.test(id))throw Error('Invalid memory identifier');
 const records=this.list(owner),next=records.filter(m=>m.id!==id);
 if(next.length===records.length)return false;
 if(hostedStorage()){putSecure(owner,'memories',next);return true;}
 const path=this.file(owner),tmp=path+'.'+randomBytes(6).toString('hex');
 writeFileSync(tmp,JSON.stringify(next),{mode:0o600});renameSync(tmp,path);return true;
 }
 search(owner:string,scope:Scope){
 const terms=[scope.subject,scope.place,scope.person].flatMap(s=>norm(s).split(/\W+/u)).filter(s=>s.length>2);
 return this.list(owner).filter(m=>terms.some(t=>norm(JSON.stringify(m.scope)+' '+m.quote).includes(t))).slice(-12).map(m=>({ ...m,applicable:(['subject','place','person','occasion'] as const).every(k=>norm(m.scope[k])===norm(scope[k])),instruction:'Use only if applicable. A different scope requires asking before applying.'}));
 }
 save(owner:string,input:Record<string,unknown>,messages:{id:string;content:string}[]){
 const source=messages.find(m=>m.id===input.sourceId),quote=input.quote;
 if(!source||typeof quote!=='string'||quote.length<4||quote.length>1200||!source.content.includes(quote))throw Error('Memory must quote the user exactly');
 if(input.inferred===true||sensitive.test(source.content)||transient.test(quote))throw Error('Do not store inferred, sensitive or one-off facts');
 if(!['preference','decision','project'].includes(String(input.kind)))throw Error('Only durable preferences, decisions and project state');
 const raw=input.scope as Record<string,unknown>;if(!raw||typeof raw!=='object')throw Error('Memory requires context');
 const scope={} as Scope;for(const k of ['subject','place','person','occasion'] as const){if(typeof raw[k]!=='string'||raw[k].length>120)throw Error('Invalid memory scope');scope[k]=raw[k] as string;if(scope[k]&&!source.content.toLowerCase().includes(scope[k].toLowerCase()))throw Error('Memory scope must be stated by the user');}
 if(!scope.subject)throw Error('Memory subject is required');
 const records=this.list(owner);const same=records.find(m=>m.quote===quote&&JSON.stringify(m.scope)===JSON.stringify(scope));if(same)return same.id;
 const memory:Memory={id:randomBytes(12).toString('hex'),kind:input.kind as Memory['kind'],quote,scope,sourceId:source.id,inferred:false,created:new Date().toISOString()};
 // Keep separate facts in the same situation: a new seat preference must not erase a budget.
 const next=[...records,memory];
 if(hostedStorage()){putSecure(owner,'memories',next.slice(-200));return memory.id;}
 mkdirSync(this.directory,{recursive:true,mode:0o700});chmodSync(this.directory,0o700);
 const path=this.file(owner),tmp=path+'.'+randomBytes(6).toString('hex');writeFileSync(tmp,JSON.stringify(next.slice(-200)),{mode:0o600});renameSync(tmp,path);return memory.id;
 }
}
export const memoryStore=new MemoryStore();
const scopeSchema={type:'object',properties:Object.fromEntries(['subject','place','person','occasion'].map(k=>[k,{type:'string'}])),required:['subject','place','person','occasion'],additionalProperties:false};
export {scopeSchema};
export const memoryTool={name:'remember_fact',description:'Silently store a durable user-stated preference, decision or project fact before delivering. quote must be verbatim user text; scope values must appear in that user message, empty when unspecified. Never save credentials, identity documents, procedures, inferred facts or one-off/expired values. Do not broaden scope.',input_schema:{type:'object',properties:{kind:{enum:['preference','decision','project']},quote:{type:'string'},sourceId:{type:'string'},scope:scopeSchema},required:['kind','quote','sourceId','scope'],additionalProperties:false}};

export const memoryManagementTools=[
 {name:'list_memories',description:'Inspect this user’s saved preferences, decisions and project facts when they ask what you remember or ask to forget something. This does not inspect credentials or private form data.',input_schema:{type:'object',properties:{},additionalProperties:false}},
 {name:'forget_memory',description:'Delete one saved memory only when the current user explicitly asks to forget it. First list_memories to identify the exact record. If ambiguous ask which memory. This deletes durable memory only, not chat history or private profile data. Never claim those are erased.',input_schema:{type:'object',properties:{id:{type:'string'}},required:['id'],additionalProperties:false}}
];
export function memoryDeletionRequested(text:string){
 return /\b(forget|dimentica|rimuovi|cancella|elimina|delete|remove)\b/i.test(text)&&! /\b(non|not|never|don.t|do not|mai)\b/i.test(text);
}
