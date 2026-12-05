import {NextRequest,NextResponse} from 'next/server';
import {timingSafeEqual} from 'node:crypto';
import {hostedStorage} from '../../../../lib/runtime/session-token';
import {cacheKey,flushStore,loadOwners,newContext,rateLimit,refreshOwner,rpc,runWithContext} from '../../../../lib/runtime/request-store';
import {internalOwnerSession} from '../../../../lib/runtime/auth';
import {scheduleDue,recoverInterrupted,claimNext,completeJob,updateJob,runtimeState,type Job} from '../../../../lib/runtime/jobs';
import {POST as chat} from '../../chat/route';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=300;
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
function authorized(request:NextRequest){const secret=process.env.CRON_SECRET||'';if(secret.length<32)return false;const expected=Buffer.from('Bearer '+secret),actual=Buffer.from(request.headers.get('authorization')||'');return actual.length===expected.length&&timingSafeEqual(actual,expected);}
/**
 * Vercel Cron replacement for `npm run worker`. Same rules as the local worker:
 * background jobs are delegated, read-only research/drafting (no buying, sign-in,
 * booking or sending); catch-up is capped at five minutes, so an outage never
 * replays old routines in a burst; an interrupted job is surfaced, never replayed.
 */
export async function GET(request:NextRequest){
 if(!authorized(request))return json({error:'Unauthorized'},401);
 if(!hostedStorage())return json({error:'Hosted storage not configured'},503);
 const origin=process.env.LELLA_PUBLIC_ORIGIN;if(!origin)return json({error:'LELLA_PUBLIC_ORIGIN missing'},503);
 // One runner at a time across instances: a second invocation inside the window exits.
 if(!(await rateLimit('cron:routines:lock',1,270)))return json({busy:true});
 const ctx=newContext({system:true}),started=Date.now(),processed:string[]=[];
 const rows=await rpc<{owner_key:string;user_id:string|null;payload:string}[]>('lella_records_by_name',{p_name:'runtime'});
 for(const row of rows||[])if(row.user_id){ctx.ownerUsers.set(row.owner_key,row.user_id);ctx.cache.set(cacheKey(row.owner_key,'runtime'),row.payload);}
 await loadOwners(ctx,['runtime-system']);
 try{
  await runWithContext(ctx,async()=>{
   recoverInterrupted();scheduleDue();await flushStore(ctx);
   while(Date.now()-started<150000){
    const job:Job|null=claimNext();if(!job)break;
    await flushStore(ctx);// The running state is stored before any work starts.
    try{
     const access=internalOwnerSession(job.owner);
     const response=await chat(new NextRequest(origin+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Host:new URL(origin).host,Cookie:'lella-browser='+access},body:JSON.stringify({requestId:job.id,conversationId:job.threadId,delegated:true,messages:[{role:'user',content:job.prompt}]}),signal:AbortSignal.timeout(Math.max(30000,240000-(Date.now()-started)))}));
     const data=await response.json();
     await refreshOwner(ctx,job.owner);// Respect a cancellation made while the job was running.
     const current=runtimeState(job.owner).jobs.find(j=>j.id===job.id);
     if(current?.state==='running'){if(!response.ok||!data.response)updateJob(job.owner,job.id,{state:'failed',error:'Risultato non disponibile. Riprova dalla conversazione.'});else completeJob(job.owner,job.id,data.response);}
    }catch{
     try{await refreshOwner(ctx,job.owner);const current=runtimeState(job.owner).jobs.find(j=>j.id===job.id);if(current?.state==='running')updateJob(job.owner,job.id,{state:'interrupted',error:'Esecuzione interrotta. Controlla i risultati prima di avviarla di nuovo.'});}catch{/* recoverInterrupted surfaces it on the next run */}
    }
    await flushStore(ctx);processed.push(job.id);
   }
  });
  await flushStore(ctx);
  return json({processed:processed.length,errors:ctx.errors.length});
 }catch(error){console.error('Lella cron failed',error instanceof Error?error.message:'');await flushStore(ctx).catch(()=>{});return json({error:'Cron failed'},500);}
}
