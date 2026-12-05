import {withStore} from '../../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {allowedOrigin} from '../../../../lib/runtime/auth';
import {localOwner} from '../../../../lib/runtime/access';
import {submitDocuments} from '../../../../lib/browser-documents';
export const runtime='nodejs';
async function POST_handler(request:NextRequest){
 const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
 if(!allowedOrigin(request.headers.get('origin'),request.headers.get('host'))||request.headers.get('x-lella-client-transport')==='insecure-lan')return json({error:'Accesso non consentito.'},403);
 let owner:string;try{owner=localOwner(request);}catch{return json({error:'Sessione richiesta.'},401);}
 const files=new Map<string,{name:string;mimeType:string;buffer:Buffer}>();
 try{if(Number(request.headers.get('content-length'))>16*1048576)return json({error:'Modulo riservato: massimo 15 MB per invio.'},413);
 const data=await request.formData();let total=0;
 for(const [key,value] of data){if(key==='challengeId')continue;if(typeof value==='string'||files.has(key))throw Error('Modulo riservato: allegato non valido.');total+=value.size;if(total>15*1048576)throw Error('Modulo riservato: massimo 15 MB per invio.');files.set(key,{name:value.name.replace(/[\/\\\x00-\x1f]/g,'').slice(0,160),mimeType:value.type,buffer:Buffer.from(await value.arrayBuffer())});}
 return json(await submitDocuments(owner,String(data.get('challengeId')||''),files));
 }catch(e){return json({error:e instanceof Error&&e.message.startsWith('Modulo riservato:')?e.message:'Modulo riservato: caricamento non completato. Riapri la scheda.'},400);}finally{for(const file of files.values())file.buffer.fill(0);}
}
export const POST=withStore(POST_handler);
