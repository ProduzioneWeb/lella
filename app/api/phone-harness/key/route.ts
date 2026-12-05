import {withStore} from '../../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../../lib/runtime/access';
import {getSecure,putSecure,removeSecure} from '../../../../lib/agent/secure-store';
export const runtime='nodejs';
const name='phone-harness-api-key';
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function GET_handler(request:NextRequest){
 try{return json({saved:!!getSecure(localOwner(request),name)});}catch{return json({error:'Accedi di nuovo a Lella.'},401);}
}
async function POST_handler(request:NextRequest){
 let owner:string;try{owner=localOwner(request);}catch{return json({error:'Sessione o origine non valida.'},401);}
 if(request.headers.get('x-lella-client-transport')==='insecure-lan')return json({error:'Usa HTTPS o apri Lella su questo computer.'},403);
 try{
 const body=await limitedBody(request,4096);
 if(body.action==='remove'){removeSecure(owner,name);return json({saved:false});}
 if(body.action!=='save'||typeof body.key!=='string')return json({error:'Inserisci una chiave API.'},400);
 const key=body.key.trim();
 if(key.length<16||key.length>2048||/\s/.test(key))return json({error:'Controlla la chiave: non deve contenere spazi.'},400);
 putSecure(owner,name,{key,created:Date.now()});
 return json({saved:true});
 }catch{return json({error:'Salvataggio non riuscito. Riprova.'},400);}
}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
