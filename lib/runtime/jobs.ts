import {hostedStorage} from './session-token';
import {storeContext} from './request-store';
import {mergeThread} from './threads';
import {randomBytes} from 'node:crypto';
import {getSecure,putSecure} from '../agent/secure-store';
import type {PublicReply} from '../agent/responses';
export type Job={id:string;owner:string;prompt:string;threadId:string;state:'queued'|'running'|'done'|'failed'|'cancelled'|'interrupted';created:number;updated:number;result?:PublicReply;error?:string;routineId?:string;occurrence?:string;read:boolean};
export type Routine={id:string;threadId?:string;title:string;prompt:string;cron:string;timezone:string;enabled:boolean;created:number;lastOccurrence?:string;lastResult?:string};
type State={jobs:Job[];routines:Routine[]};
const state=(owner:string):State=>getSecure<State>(owner,'runtime')||{jobs:[],routines:[]};
function save(owner:string,value:State){putSecure(owner,'runtime',value);if(hostedStorage())return;const owners=getSecure<string[]>('runtime-system','owners')||[];if(!owners.includes(owner))putSecure('runtime-system','owners',[...owners,owner]);}
/** Hosted: owners are discovered from stored runtime records by the cron route. */
export function owners(){if(hostedStorage())return [...(storeContext()?.ownerUsers.keys()||[])];return getSecure<string[]>('runtime-system','owners')||[];}
export function runtimeState(owner:string){return state(owner);}
const text=(v:unknown,max:number)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Testo non valido');return v.trim();};
const thread=(v:unknown)=>{const id=text(v,80);if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id))throw Error('Conversazione non valida');return id;};
// Restricted, documented five-field cron: hourly, daily or weekly. No sub-hourly jobs.
export function validateSchedule(cron:string,timezone:string){if(!/^([0-5]?\d) (\*|[01]?\d|2[0-3]) \* \* (\*|[0-6])$/.test(cron))throw Error('Usa una cadenza oraria, giornaliera o settimanale.');new Intl.DateTimeFormat('en',{timeZone:timezone}).format();return cron;}
export function occurrence(r:Routine,now:number){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:r.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(now);const p=Object.fromEntries(parts.map(p=>[p.type,p.value]));const [minute,hour,,,day]=r.cron.split(' ');if(Number(minute)!==Number(p.minute)||(hour!=='*'&&Number(hour)!==Number(p.hour))||(day!=='*'&&Number(day)!==['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday)))return null;return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;}
export function enqueue(owner:string,prompt:string,threadId='main',extra:Partial<Pick<Job,'routineId'|'occurrence'>>={}){const s=state(owner);if(s.jobs.filter(j=>['queued','running'].includes(j.state)).length>=10)throw Error('Hai già 10 attività in attesa.');if(extra.occurrence&&s.jobs.some(j=>j.routineId===extra.routineId&&j.occurrence===extra.occurrence))return s.jobs.find(j=>j.routineId===extra.routineId&&j.occurrence===extra.occurrence)!;const job:Job={id:randomBytes(16).toString('hex'),owner,prompt:text(prompt,4000),threadId:thread(threadId),state:'queued',created:Date.now(),updated:Date.now(),read:false,...extra};s.jobs=s.jobs.filter(j=>!['done','failed','cancelled','interrupted'].includes(j.state)).concat(s.jobs.filter(j=>['done','failed','cancelled','interrupted'].includes(j.state)).slice(-90),job);save(owner,s);return job;}
export function updateJob(owner:string,id:string,patch:Partial<Pick<Job,'state'|'result'|'error'|'read'>>){const s=state(owner),job=s.jobs.find(j=>j.id===id);if(!job)throw Error('Attività non trovata');if(job.state==='cancelled'&&patch.state&&patch.state!=='cancelled')return job;Object.assign(job,patch,{updated:Date.now()});save(owner,s);return job;}
export function createRoutine(owner:string,input:Record<string,unknown>){const s=state(owner);if(s.routines.length>=20)throw Error('Limite di 20 routine raggiunto.');const cron=text(input.cron,40),timezone=text(input.timezone,100);validateSchedule(cron,timezone);const routine:Routine={id:randomBytes(16).toString('hex'),threadId:thread(input.threadId??'main'),title:text(input.title,100),prompt:text(input.prompt,4000),cron,timezone,enabled:true,created:Date.now()};s.routines.push(routine);save(owner,s);return routine;}
export function editRoutine(owner:string,id:string,enabled:boolean,remove=false){const s=state(owner),r=s.routines.find(r=>r.id===id);if(!r)throw Error('Routine non trovata');r.enabled=enabled;if(remove)s.routines=s.routines.filter(r=>r.id!==id);save(owner,s);}
export function scheduleDue(now=Date.now()){
 const previous=getSecure<number>('runtime-system','last-scan')??now;
 // Catch a short worker restart or busy interval without replaying days of stale work.
 const start=Math.floor(Math.max(previous,now-300000)/60000)*60000;
 for(let tick=start;tick<=now;tick+=60000)for(const owner of owners())for(const r of state(owner).routines){
  if(!r.enabled||r.created>tick+59999)continue;const key=occurrence(r,tick);if(!key||r.lastOccurrence===key)continue;
  try{enqueue(owner,r.prompt,r.threadId||'main',{routineId:r.id,occurrence:key});}catch{continue;}
  const s=state(owner),current=s.routines.find(x=>x.id===r.id);if(current){current.lastOccurrence=key;save(owner,s);}
 }
 putSecure('runtime-system','last-scan',now);
}
export function recoverInterrupted(now=Date.now()){for(const owner of owners()){const s=state(owner);let changed=false;for(const j of s.jobs)if(j.state==='running'&&now-j.updated>240000){j.state='interrupted';j.error='Esecuzione interrotta. Controlla i risultati prima di avviarla di nuovo.';j.updated=now;changed=true;}if(changed)save(owner,s);}}
export function claimNext(){for(const owner of owners()){const s=state(owner),job=s.jobs.find(j=>j.state==='queued');if(job){job.state='running';job.updated=Date.now();save(owner,s);return job;}}return null;}
export function completeJob(owner:string,id:string,result:PublicReply){const s=state(owner),j=s.jobs.find(j=>j.id===id);if(!j||j.state!=='running')return;let visible=result;if(j.routineId){const r=s.routines.find(r=>r.id===j.routineId);const fingerprint=JSON.stringify(result.sends.map(({text,cards})=>({text,cards})));if(r?.lastResult===fingerprint)visible={sends:[]};if(r)r.lastResult=fingerprint;}if(visible.sends.length)mergeThread(owner,j.threadId,[{id:'background-'+id,role:'assistant',content:visible.sends.map(s=>s.text).join(' '),response:visible}]);j.result=visible;j.state='done';j.updated=Date.now();save(owner,s);}
