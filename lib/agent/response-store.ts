import {getSecure,putSecure} from './secure-store';
import {createHash} from 'node:crypto';
import type {Notes,PublicReply} from './responses';
export class ResponseConflictError extends Error{}
export class ResponseCapacityError extends Error{}
export function responseStartFailure(error:unknown){if(error instanceof ResponseConflictError)return {status:409,message:'Questo messaggio è già associato a una richiesta diversa. Invia un nuovo messaggio.'};if((error as {code?:string})?.code==='ENOSPC')return {status:507,message:'Spazio su disco insufficiente per salvare la richiesta. Libera spazio e premi Riprova.'};return {status:503,message:error instanceof ResponseCapacityError?'Troppe richieste salvate. Riprova più tardi.':'Non riesco a salvare la richiesta. Riprova tra poco.'};}
type Entry={owner:string;id:string;fingerprint:string;state:'running'|'answered'|'awaiting_input'|'failed';created:number;failureReason?:string;notes?:Notes;reply?:PublicReply};
const root=globalThis as typeof globalThis & {lellaResponses?:Map<string,Entry>};
const entries=root.lellaResponses??=new Map<string,Entry>();
const key=(owner:string,id:string)=>createHash('sha256').update(owner+'|'+id).digest('hex');
const hydrated=new Set<string>();
function hydrate(owner:string){if(hydrated.has(owner))return;for(const e of getSecure<Entry[]>(owner,'response-ledger')||[]){if(Date.now()-e.created>86400000||entries.has(key(owner,e.id)))continue;if(e.state==='running')e.state='failed';entries.set(key(owner,e.id),e);}hydrated.add(owner);}
function persist(owner:string){putSecure(owner,'response-ledger',[...entries.values()].filter(e=>e.owner===owner).slice(-200));}
/** Local preview ledger. Owner-scoped, bounded, expires after 24h; never returned as evidence to the UI. */
export function beginResponse(owner:string,id:string,input:string){
 hydrate(owner);
 for(const [k,e] of entries)if(Date.now()-e.created>86400000)entries.delete(k);
 const k=key(owner,id),fingerprint=createHash('sha256').update(input).digest('hex'),old=entries.get(k);
 if(old){if(old.fingerprint!==fingerprint)throw new ResponseConflictError('Message ID already used');if(old.state!=='failed')return old;}
 if(entries.size>=1000)throw new ResponseCapacityError('Response ledger full');
 const entry:Entry={owner,id,fingerprint,state:'running',created:Date.now()};entries.set(k,entry);try{persist(owner);}catch(error){if(old)entries.set(k,old);else entries.delete(k);throw error;}return undefined;
}
export function finishResponse(owner:string,id:string,reply:PublicReply,notes:Notes){hydrate(owner);const e=entries.get(key(owner,id));if(!e||e.state!=='running')throw Error('Answer already delivered');e.notes=notes;e.reply=reply;e.state=reply.sends[0]?.type==='question'?'awaiting_input':'answered';if(e.state==='answered')for(const id of reply.sends.flatMap(s=>s.answersTo)){const prior=entries.get(key(owner,id));if(prior?.state==='awaiting_input'){prior.state='answered';prior.reply=reply;prior.notes=notes;}}persist(owner);}
export function failResponse(owner:string,id:string,reason?:string){const e=entries.get(key(owner,id));if(e?.state==='running'){e.state='failed';if(reason)e.failureReason=reason.slice(0,500);persist(owner);}}
export function responseContext(owner:string,ids:string[]){hydrate(owner);return ids.slice(-20).flatMap(id=>{const e=entries.get(key(owner,id));return e?.notes?[{requestId:id,state:e.state,notes:e.notes,reply:e.reply}]:[];});}

export function settleSuperseded(owner:string,ids:string[],reply:PublicReply,notes:Notes){for(const id of ids){const e=entries.get(key(owner,id));if(e&&e.state!=='answered'){e.reply=reply;e.notes=notes;e.state='answered';}}persist(owner);}
