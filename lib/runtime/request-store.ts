import {AsyncLocalStorage} from 'node:async_hooks';
import {hostedStorage,openSession} from './session-token';
import {workspaceOwner} from './workspace';
/**
 * Request-scoped cache for the hosted Supabase backend.
 *
 * The domain code uses a synchronous getSecure/putSecure API. On Vercel each request
 * preloads the signed-in user's encrypted records, reads from this cache, and writes
 * through to Postgres immediately. Responses wait for pending writes (streams flush
 * before closing), so nothing is acknowledged before it is stored.
 */
export type StoreContext={userId:string|null;owners:Set<string>;ownerUsers:Map<string,string>;cache:Map<string,string|null>;pending:Map<string,Promise<void>>;errors:unknown[];system:boolean};
const root=globalThis as typeof globalThis & {lellaRequestStore?:AsyncLocalStorage<StoreContext>};
const als=root.lellaRequestStore??=new AsyncLocalStorage<StoreContext>();
export const storeContext=()=>als.getStore();
export const cacheKey=(owner:string,name:string)=>owner+'\0'+name;
/** Large file payloads are stored separately and fetched only when needed. */
export const blobName=(name:string)=>/^(attachment|artifact)-[a-f0-9]{48}$/.test(name)||name.startsWith('download-content-');
export function newContext(init:Partial<StoreContext>={}):StoreContext{return {userId:null,owners:new Set(),ownerUsers:new Map(),cache:new Map(),pending:new Map(),errors:[],system:false,...init};}
export async function rpc<T=unknown>(fn:string,body:Record<string,unknown>):Promise<T>{
 const url=process.env.SUPABASE_URL,anon=process.env.SUPABASE_ANON_KEY,secret=process.env.LELLA_SERVICE_SECRET;
 if(!url||!anon||!secret)throw Error('Archivio non configurato sul server.');
 const response=await fetch(url.replace(/\/$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:anon,Authorization:'Bearer '+anon,'Content-Type':'application/json'},body:JSON.stringify({p_secret:secret,...body}),cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Storage '+fn+' failed: '+response.status);
 const text=await response.text();return (text?JSON.parse(text):null) as T;
}
/** Load every small record of the given owners without overwriting newer local state. */
export async function loadOwners(ctx:StoreContext,owners:string[]){
 const missing=[...new Set(owners)].filter(o=>o&&!ctx.owners.has(o));if(!missing.length)return;
 const rows=await rpc<{owner_key:string;name:string;payload:string}[]>('lella_records_load',{p_owner_keys:missing});
 for(const row of rows||[]){const k=cacheKey(row.owner_key,row.name);if(!ctx.cache.has(k))ctx.cache.set(k,row.payload);}
 for(const o of missing)ctx.owners.add(o);
}
export function userFor(ctx:StoreContext,owner:string){return ctx.ownerUsers.get(owner)??(ctx.owners.has(owner)&&!ctx.system?ctx.userId:null);}
export function queueWrite(ctx:StoreContext,owner:string,name:string,payload:string|null){
 const k=cacheKey(owner,name),kind=blobName(name)?'blob':'record',user=userFor(ctx,owner);
 const previous=ctx.pending.get(k)||Promise.resolve();
 const next=previous.then(()=>payload===null?rpc('lella_record_delete',{p_kind:kind,p_owner_key:owner,p_name:name}):rpc('lella_record_put',{p_kind:kind,p_user:user,p_owner_key:owner,p_name:name,p_payload:payload})).then(()=>undefined,error=>{ctx.errors.push(error);console.error('Lella storage write failed',kind,error instanceof Error?error.message:'');});
 ctx.pending.set(k,next);void next.then(()=>{if(ctx.pending.get(k)===next)ctx.pending.delete(k);});
}
export async function flushStore(ctx:StoreContext){while(ctx.pending.size)await Promise.all([...ctx.pending.values()]);}
/** Persist local writes, then replace the cached records of one owner with the stored state. */
export async function refreshOwner(ctx:StoreContext,owner:string){
 await flushStore(ctx);const rows=await rpc<{owner_key:string;name:string;payload:string}[]>('lella_records_load',{p_owner_keys:[owner]});
 for(const k of [...ctx.cache.keys()])if(k.startsWith(owner+'\0')&&!blobName(k.slice(owner.length+1)))ctx.cache.delete(k);
 for(const row of rows||[])ctx.cache.set(cacheKey(row.owner_key,row.name),row.payload);ctx.owners.add(owner);
}
/** Fetch large payloads (attachments, files) before synchronous reads. */
export async function prefetchSecure(owner:string,names:string[]){
 const ctx=storeContext();if(!hostedStorage()||!ctx)return;
 await Promise.all(names.filter(n=>blobName(n)&&!ctx.cache.has(cacheKey(owner,n))).slice(0,20).map(async name=>{
  if(!ctx.owners.has(owner))return;const payload=await rpc<string|null>('lella_blob_get',{p_owner_key:owner,p_name:name});
  if(!ctx.cache.has(cacheKey(owner,name)))ctx.cache.set(cacheKey(owner,name),payload??null);
 }));
}
/** Fixed-window rate limit shared by every serverless instance (in-memory locally). */
const localBuckets=new Map<string,{hits:number;until:number}>();
export async function rateLimit(bucket:string,limit:number,windowSeconds:number){
 if(!hostedStorage()){const now=Date.now();for(const [k,v] of localBuckets)if(v.until<now)localBuckets.delete(k);const b=localBuckets.get(bucket)||{hits:0,until:now+windowSeconds*1000};b.hits++;localBuckets.set(bucket,b);return b.hits<=limit;}
 return await rpc<boolean>('lella_rate_hit',{p_bucket:bucket.slice(0,200),p_limit:limit,p_window_seconds:windowSeconds});
}
function cookieValue(request:Request,name:string){const header=request.headers.get('cookie')||'';for(const part of header.split(';')){const i=part.indexOf('=');if(i>0&&part.slice(0,i).trim()===name)return decodeURIComponent(part.slice(i+1).trim());}return undefined;}
async function finish(ctx:StoreContext,response:Response){
 const type=response.headers.get('content-type')||'';
 if(response.body&&(type.includes('ndjson')||type.includes('event-stream'))){
  const body=response.body.pipeThrough(new TransformStream({async flush(){await flushStore(ctx);}}));
  return new Response(body,{status:response.status,statusText:response.statusText,headers:response.headers});
 }
 await flushStore(ctx);
 if(ctx.errors.length)return Response.json({error:'Salvataggio non riuscito. Riprova.'},{status:503,headers:{'Cache-Control':'no-store'}});
 return response;
}
/** Wraps a route handler so hosted storage is loaded for the signed-in user. */
export function withStore<A extends unknown[]>(handler:(request:never,...rest:A)=>Promise<Response>|Response){
 return async (request:Request,...rest:A):Promise<Response>=>{
  const call=()=>Promise.resolve(handler(request as never,...rest));
  if(!hostedStorage())return call();
  const session=openSession(cookieValue(request,'lella-browser'));
  const owners=session?[session.owner,workspaceOwner(session.owner,'business')]:[];
  const existing=storeContext();
  if(existing){if(session){for(const o of owners)if(!existing.ownerUsers.has(o))existing.ownerUsers.set(o,session.userId);}await loadOwners(existing,owners);return call();}
  const ctx=newContext({userId:session?.userId??null});
  try{await loadOwners(ctx,owners);}catch(error){console.error('Lella storage load failed',error instanceof Error?error.message:'');return Response.json({error:'Archivio temporaneamente non disponibile. Riprova.'},{status:503,headers:{'Cache-Control':'no-store'}});}
  const response=await als.run(ctx,call);
  return finish(ctx,response);
 };
}
export function runWithContext<T>(ctx:StoreContext,fn:()=>Promise<T>){return als.run(ctx,fn);}
