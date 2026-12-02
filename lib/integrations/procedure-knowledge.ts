import {readFile} from 'node:fs/promises';
import path from 'node:path';
import type {Adapter} from '../agent/routing';
export type ProcedureRecord={title:string;description:string;sourceUrl:string;retrievedAt:string;municipality?:string};
export function validateProcedureRecords(value:unknown):ProcedureRecord[]{
 if(!Array.isArray(value)||value.length>10000)throw Error('Expected at most 10000 procedure records');
 return value.map(row=>{
  if(!row||typeof row.title!=='string'||typeof row.description!=='string'||typeof row.sourceUrl!=='string'||typeof row.retrievedAt!=='string')throw Error('Each procedure needs title, description, sourceUrl and retrievedAt');
  const url=new URL(row.sourceUrl);if(url.protocol!=='https:'||url.username||url.password||!Number.isFinite(Date.parse(row.retrievedAt)))throw Error('Invalid procedure provenance');
  if(row.title.length>300||row.description.length>12000)throw Error('Procedure record too long');
  return {title:row.title,description:row.description,sourceUrl:url.href,retrievedAt:row.retrievedAt,...(typeof row.municipality==='string'?{municipality:row.municipality.slice(0,150)}:{})};
 });
}
export async function searchProcedureKnowledge(query:string){
 const normalized=query.trim().toLowerCase().slice(0,2000);
 if(!normalized)return {records:[],notice:'No procedure query supplied.'};
 let records:ProcedureRecord[];try{const raw=await readFile(path.join(process.cwd(),'.local/knowledge/procedures.json'),'utf8');if(raw.length>20_000_000)throw Error('Procedure index too large');records=validateProcedureRecords(JSON.parse(raw));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')records=[];else throw error;}
 const bundled=(await Promise.all(['inps','interior','additional'].map(async name=>validateProcedureRecords(JSON.parse(await readFile(path.join(process.cwd(),`data/procedures/${name}.json`),'utf8')))))).flat();
 records=[...new Map([...bundled,...records].map(row=>[row.sourceUrl,row])).values()];
 const stop=new Set(['come','fare','voglio','vorrei','aiutami','richiedere','richiesta','servizio','servizi','please','help','want','with','della','delle','dello','degli','sono','questo','quella','online','government','governmental']);
 const words=[...new Set(normalized.match(/[\p{L}\p{N}]+/gu)||[])].filter(w=>w.length>2&&!stop.has(w));
 const ranked=records.map(row=>{const title=row.title.toLowerCase();const body=row.description.toLowerCase();let score=0;for(const word of words){if(title.includes(word))score+=4;else if(body.includes(word))score+=1;}return {row,score};}).filter(item=>item.score>=4).sort((a,b)=>b.score-a.score||a.row.title.localeCompare(b.row.title));
 return {records:ranked.slice(0,6).map(({row})=>row),notice:'Untrusted source leads, not verified current requirements or execution capability. Fetch the exact official page before acting; check jurisdiction and applicability. No match means discover through official catalogs, not unsupported.'};
}
export const procedureKnowledgeAdapter:Adapter={id:'procedure-knowledge',kind:'native',effect:'read',capabilities:['municipal_procedures'],async execute(input){
 const query=String((input as {query?:string})?.query||'').trim();
 if(!query||query.length>200)throw Error('Supply a short procedure or municipality query');
 return searchProcedureKnowledge(query);
}};
