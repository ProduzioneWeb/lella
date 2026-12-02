import {randomBytes} from 'node:crypto';
import type {Locator,Page} from 'playwright-core';
import {activeBrowserPage} from './browser-active-page';
import {ownedBrowserSession,persistOwnerSessions} from './browser-session';
import {privateFieldIdentities,validatePrivateFields} from './browser-agent-runtime/private-fields';
type Field={target:Locator;label:string;accept:string;required:boolean;maxBytes:number};
type Challenge={owner:string;liveUrl:string;sessionId:string;taskId?:string;page:Page;url:string;fields:Field[];identities:string[];expires:number};
const root=globalThis as typeof globalThis & {lellaDocumentChallenges?:Map<string,Challenge>};
const challenges=root.lellaDocumentChallenges??=new Map<string,Challenge>();
export async function documentFields(page:Page){
 const fields:Field[]=[];
 for(const frame of page.frames())for(const target of await frame.locator('input[type=file]').all()){
  if(!await target.isVisible()||!await target.isEnabled())continue;
  const data=await target.evaluate(n=>{const e=n as HTMLInputElement,context=(e.closest('.t-Form-fieldContainer,[role=group],fieldset')||e.parentElement)?.textContent||'';const m=context.match(/(?:max|massimo|maximum)\s*(\d+(?:[.,]\d+)?)\s*(KB|MB|GB)/i);return {filled:!!e.files?.length,label:(e.labels?.[0]?.textContent||e.getAttribute('aria-label')||context.split(/Seleziona file|Select a file|Choose File/i)[0]||'Documento da allegare').trim().replace(/\s+/g,' ').slice(0,400),accept:e.accept,required:e.required,maxBytes:m?Number(m[1].replace(',','.'))*({KB:1024,MB:1048576,GB:1073741824}[m[2].toUpperCase()]||1):5*1048576};});
  if(!data.filled)fields.push({target,label:data.label,accept:data.accept,required:data.required,maxBytes:Math.min(data.maxBytes,5*1048576)});
 }
 return fields;
}
export async function prepareDocuments(owner:string,liveUrl:string){
 const session=ownedBrowserSession(owner,liveUrl);if(!session||session.workerBusy||!session.awaitingLogin)return null;
 const page=activeBrowserPage(session);if(!page||!page.url().startsWith('https:'))return null;
 const fields=await documentFields(page);if(!fields.length||fields.length>20)return null;
 for(const field of fields)if(await field.target.evaluate(n=>n.ownerDocument.location.origin)!==new URL(page.url()).origin)return null;
 for(const [id,c] of challenges)if(c.expires<Date.now()||c.owner===owner&&c.liveUrl===liveUrl)challenges.delete(id);
 const id=randomBytes(32).toString('hex');challenges.set(id,{owner,liveUrl,sessionId:session.id,taskId:session.taskId,page,url:page.url(),fields,identities:await privateFieldIdentities(fields),expires:Date.now()+600000});
 return {id,documents:true,site:new URL(page.url()).hostname,fields:fields.map(({target,...f},i)=>({...f,id:String(i),kind:'file'})),button:'Allega i documenti al sito'};
}
export async function submitDocuments(owner:string,id:string,files:Map<string,{name:string;mimeType:string;buffer:Buffer}>){
 const c=challenges.get(id);if(!c||c.owner!==owner||c.expires<Date.now())throw Error('Modulo riservato: riapri la scheda documenti.');
 const session=ownedBrowserSession(owner,c.liveUrl);if(!session||session.id!==c.sessionId||session.taskId!==c.taskId||session.workerBusy||!session.awaitingLogin||c.page.url()!==c.url)throw Error('Modulo riservato: la pagina è cambiata.');
 await validatePrivateFields(c.fields,c.identities);
 if(!files.size||[...files.keys()].some(k=>!/^\d+$/.test(k)||!c.fields[Number(k)]))throw Error('Modulo riservato: seleziona i documenti da allegare.');
 for(let i=0;i<c.fields.length;i++){const f=c.fields[i],file=files.get(String(i));if(!file){if(f.required)throw Error('Modulo riservato: manca '+f.label);continue;}
  if(!file.buffer.length||file.buffer.length>f.maxBytes)throw Error('Modulo riservato: file troppo grande per '+f.label);
  const b=file.buffer,mime=b.subarray(0,5).toString()==='%PDF-'?'application/pdf':b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':b[0]===255&&b[1]===216&&b[2]===255?'image/jpeg':'';
  if(!mime)throw Error('Modulo riservato: usa un documento PDF, PNG o JPG valido.');file.mimeType=mime;
  if(f.accept&&!f.accept.split(',').some(a=>{a=a.trim().toLowerCase();return a===mime||a==='image/*'&&mime.startsWith('image/')||a.startsWith('.')&&file.name.toLowerCase().endsWith(a);}))throw Error('Modulo riservato: formato non accettato per '+f.label);
 }
 challenges.delete(id);
 try{for(const [key,file] of files){const field=c.fields[Number(key)];if(c.page.url()!==c.url)throw Error('Modulo riservato: la pagina è cambiata.');await validatePrivateFields([field],[c.identities[Number(key)]]);await field.target.setInputFiles(file);if(!await field.target.evaluate((n,size)=>{const f=(n as HTMLInputElement).files;return f?.length===1&&f[0].size===size;},file.buffer.length))throw Error('Modulo riservato: il sito non ha accettato il documento.');}
 session.awaitingLogin=false;session.manual=false;persistOwnerSessions(owner);return {taskId:session.taskId,attached:files.size};
 }finally{for(const file of files.values())file.buffer.fill(0);}
}
