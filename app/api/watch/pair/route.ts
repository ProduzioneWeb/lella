import {withStore} from '../../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../../lib/runtime/access';
import {createWatchPairing,pairWatch,revokeWatch} from '../../../../lib/runtime/watch';
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function POST_handler(r:NextRequest){try{const body=await limitedBody(r,1024);if(body.action==='redeem'){// Native client has no cookies; possession of a short-lived pairing code is required.
 if(r.headers.get('origin'))return json({error:'Usa il codice nell’app Apple Watch.'},403);return json(pairWatch(String(body.code||'')));}
 const owner=localOwner(r);if(body.action==='revoke'){revokeWatch(owner);return json({ok:true});}if(body.action==='create')return json(createWatchPairing(owner));throw Error('Azione non valida.');}catch(error){return json({error:error instanceof Error?error.message:'Collegamento non riuscito.'},400);}}
export const POST=withStore(POST_handler);
