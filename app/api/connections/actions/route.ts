import {inThread} from '../../../../lib/thread-scope';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../../lib/runtime/access';
import {accountActions,approveAccountAction,cancelAccountAction} from '../../../../lib/integrations/google-account';
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(r:NextRequest){try{return json({actions:accountActions(localOwner(r)).filter(a=>!r.nextUrl.searchParams.has('threadId')||inThread(a,r.nextUrl.searchParams.get('threadId')!))});}catch{return json({error:'Sessione richiesta.'},401);}}
export async function POST(r:NextRequest){let owner;try{owner=localOwner(r);}catch{return json({error:'Sessione richiesta.'},401);}try{const body=await limitedBody(r);if(body.action==='approve')return json({action:await approveAccountAction(owner,String(body.id))});if(body.action==='cancel')return json({action:cancelAccountAction(owner,String(body.id))});throw Error('Azione non valida.');}catch(error){return json({error:error instanceof Error?error.message:'Operazione non riuscita.'},409);}}
