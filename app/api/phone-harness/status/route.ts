import {withStore} from '../../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner} from '../../../../lib/runtime/access';
import {phoneCloudStatus} from '../../../../lib/phone-harness/cloud';
export const runtime='nodejs';
async function GET_handler(request:NextRequest){
 const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
 let owner:string;try{owner=localOwner(request);}catch{return json({error:'Sessione richiesta.'},401);}
 try{return json(await phoneCloudStatus(owner));}catch(e){const message=e instanceof Error?e.message:'';return json({error:message.startsWith('Phone Harness:')?message:'Phone Harness: connessione non riuscita. Riprova.'},502);}
}
export const GET=withStore(GET_handler);
