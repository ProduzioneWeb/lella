import {withStore} from '../../../../lib/runtime/request-store';
import {authRequired,internalOwnerSession,revokeAppSession} from '../../../../lib/runtime/auth';
import {NextRequest,NextResponse} from 'next/server';
import {validWorker} from '../../../../lib/runtime/worker-auth';
import {scheduleDue,recoverInterrupted,claimNext,completeJob,updateJob,runtimeState,type Job} from '../../../../lib/runtime/jobs';
import {POST as chat} from '../../chat/route';
export const runtime='nodejs';
const root=globalThis as typeof globalThis & {lellaWorkerBusy?:boolean};
async function POST_handler(r:NextRequest){
 if(!['localhost','127.0.0.1'].includes(r.nextUrl.hostname)||!validWorker(r.headers.get('x-lella-worker')))return NextResponse.json({error:'Unauthorized'},{status:403});
 if(root.lellaWorkerBusy)return NextResponse.json({busy:true});
 root.lellaWorkerBusy=true;
 let poll:ReturnType<typeof setInterval>|undefined,job:Job|null=null,temporaryAccess:string|undefined;
 try{
  recoverInterrupted();scheduleDue();job=claimNext();if(!job)return NextResponse.json({idle:true});
  const claimed=job,controller=new AbortController();
  poll=setInterval(()=>{if(runtimeState(claimed.owner).jobs.find(j=>j.id===claimed.id)?.state==='cancelled')controller.abort();},1000);
  const origin=process.env.LELLA_PUBLIC_ORIGIN||'http://127.0.0.1:3000';
  const access=authRequired()?(temporaryAccess=internalOwnerSession(job.owner)):job.owner;
  const response=await chat(new NextRequest(origin+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Host:new URL(origin).host,Cookie:'lella-browser='+access},body:JSON.stringify({requestId:job.id,conversationId:job.threadId,delegated:true,messages:[{role:'user',content:job.prompt}]}),signal:controller.signal}));
  const data=await response.json();
  if(!response.ok||!data.response)updateJob(job.owner,job.id,{state:'failed',error:'Risultato non disponibile. Riprova dalla conversazione.'});
  else completeJob(job.owner,job.id,data.response);
  return NextResponse.json({processed:job.id});
 }catch{
  // An uncertain attempt is surfaced, never silently replayed after a transport error.
  if(job)updateJob(job.owner,job.id,{state:'interrupted',error:'Esecuzione interrotta. Controlla i risultati prima di avviarla di nuovo.'});
  return NextResponse.json({error:'Worker non disponibile'},{status:500});
 }finally{
  if(poll)clearInterval(poll);
  try{if(temporaryAccess)revokeAppSession(temporaryAccess);}finally{root.lellaWorkerBusy=false;}
 }
}
export const POST=withStore(POST_handler);
