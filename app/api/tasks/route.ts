import {withStore} from '../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../lib/runtime/access';
import {runtimeState,enqueue,createRoutine,editRoutine,updateJob} from '../../../lib/runtime/jobs';
export const runtime='nodejs';
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function GET_handler(r:NextRequest){try{const {jobs,routines}=runtimeState(localOwner(r));return reply({jobs:jobs.map(({owner,...job})=>job),routines:routines.map(({lastResult,...r})=>r)});}catch{return reply({error:'Sessione richiesta'},403);}}
async function POST_handler(r:NextRequest){let owner;try{owner=localOwner(r);}catch{return reply({error:'Sessione richiesta'},403);}try{const d=await limitedBody(r);if(d.action==='enqueue'){const {owner:identity,...job}=enqueue(owner,String(d.prompt||''),String(d.threadId||'main'));return reply({job});}if(d.action==='create-routine')return reply({routine:createRoutine(owner,d)});if(d.action==='toggle-routine'&&typeof d.enabled==='boolean'){editRoutine(owner,String(d.id),d.enabled);return reply({ok:true});}if(d.action==='delete-routine'){editRoutine(owner,String(d.id),false,true);return reply({ok:true});}if(d.action==='cancel'){const job=runtimeState(owner).jobs.find(j=>j.id===d.id);if(!job||!['queued','running'].includes(job.state))throw Error('Questa attività non può essere annullata');updateJob(owner,job.id,{state:'cancelled'});return reply({ok:true});}if(d.action==='read'){updateJob(owner,String(d.id),{read:true});return reply({ok:true});}throw Error('Azione non valida');}catch(e){return reply({error:e instanceof Error?e.message:'Richiesta non valida'},400);}}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
