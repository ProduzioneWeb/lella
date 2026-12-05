import {withStore,prefetchSecure} from '../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../lib/runtime/access';
import {readAttachment,listAttachments,saveAttachment,deleteAttachment,MAX_ATTACHMENT_BYTES} from '../../../lib/agent/attachments';
export const runtime='nodejs';
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function GET_handler(request:NextRequest){try{const owner=localOwner(request),id=request.nextUrl.searchParams.get('id');if(id){if(/^[a-f0-9]{48}$/.test(id))await prefetchSecure(owner,['attachment-'+id]);const file=readAttachment(owner,id);if(!file)return json({error:'Allegato non disponibile.'},404);return new NextResponse(Buffer.from(file.data,'base64'),{headers:{'Content-Type':file.mime,'Content-Disposition':(file.mime==='application/pdf'&&request.nextUrl.searchParams.get('inline')==='1'?"inline":"attachment")+"; filename*=UTF-8''"+encodeURIComponent(file.name),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}return json({files:listAttachments(owner)});}catch{return json({error:'Sessione richiesta.'},401);}}
async function POST_handler(request:NextRequest){let owner;try{owner=localOwner(request);}catch{return json({error:'Sessione richiesta.'},401);}try{
 if(Number(request.headers.get('content-length')||0)>MAX_ATTACHMENT_BYTES+16384)return json({error:'Scegli un file fino a 5 MB.'},413);
 // Bound streamed request bodies as well as Content-Length.
 const reader=request.body?.getReader();if(!reader)throw Error('File mancante.');let size=0;const chunks:Uint8Array[]=[];for(;;){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>MAX_ATTACHMENT_BYTES+16384){await reader.cancel();return json({error:'Scegli un file fino a 5 MB.'},413);}chunks.push(part.value);}
 const form=await new Response(Buffer.concat(chunks),{headers:{'Content-Type':request.headers.get('content-type')||''}}).formData();const file=form.get('file');if(!(file instanceof File))throw Error('Seleziona un file.');return json({file:saveAttachment(owner,file.name,Buffer.from(await file.arrayBuffer()),String(form.get('project')||'main'))});
 }catch(error){return json({error:error instanceof Error?error.message:'Caricamento non riuscito.'},400);}}
async function DELETE_handler(request:NextRequest){let owner;try{owner=localOwner(request);}catch{return json({error:'Sessione richiesta.'},401);}try{const body=await limitedBody(request);deleteAttachment(owner,String(body.id));return json({deleted:true});}catch{return json({error:'Allegato non disponibile.'},404);}}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
export const DELETE=withStore(DELETE_handler);
