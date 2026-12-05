import {withStore} from '../../../../lib/runtime/request-store';
import {scopedOwner} from '../../../../lib/runtime/workspace';
import {NextRequest,NextResponse} from 'next/server';
import {allowedOrigin,readAppSession} from '../../../../lib/runtime/auth';
import {limitedBody} from '../../../../lib/runtime/access';
import {beginCardCapture,cancelCardCapture,forgetSavedCard,listSavedCards,vaultStatus} from '../../../../lib/payments/vault';
export const runtime='nodejs';
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
// Require an actual signed-in account even if the rest of Lella is in local mode.
function owner(r:NextRequest){const session=readAppSession(r.cookies.get('lella-browser')?.value);if(!session?.email)throw Error('Sign in required');return scopedOwner(session.owner,r);}
async function GET_handler(r:NextRequest){try{const id=owner(r);return json({status:vaultStatus(),cards:listSavedCards(id)});}catch{return json({error:'Accedi a Lella.'},401);}}
async function POST_handler(r:NextRequest){
 if(!allowedOrigin(r.headers.get('origin'),r.headers.get('host')))return json({error:'Origine non valida.'},403);
 let id:string;try{id=owner(r);}catch{return json({error:'Accedi a Lella.'},401);}
 try{
  const body=await limitedBody(r,1024);
  if(Object.keys(body).some(k=>!['action','consent','id'].includes(k)))throw Error('Invalid request');
  if(body.action==='cancel')return json(cancelCardCapture(id));
  if(body.action==='forget')return json(forgetSavedCard(id,body.id));
  if(body.action!=='capture')throw Error('Invalid request');
  if(!vaultStatus().configured)return json({error:'Vault non configurato.',status:vaultStatus()},503);
  return json(beginCardCapture(id,body.consent));
 }catch{return json({error:'Richiesta non valida. Nessun pagamento eseguito.'},400);}
}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
