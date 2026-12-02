import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../lib/runtime/access';
import {readThread,mergeThread} from '../../../lib/runtime/threads';
const json=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(r:NextRequest){try{return json({messages:readThread(localOwner(r),r.nextUrl.searchParams.get('id')||'main')});}catch{return json({error:'Conversazione non disponibile'},403);}}
export async function POST(r:NextRequest){let owner;try{owner=localOwner(r);}catch{return json({error:'Sessione richiesta'},403);}try{const d=await limitedBody(r,1000000);mergeThread(owner,String(d.id||'main'),d.messages);return json({ok:true});}catch{return json({error:'Messaggi non validi'},400);}}
