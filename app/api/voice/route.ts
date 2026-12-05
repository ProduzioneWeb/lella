import {withStore} from '../../../lib/runtime/request-store';
import OpenAI from 'openai';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../lib/runtime/access';
export const runtime='nodejs';
const starts=new Map<string,number>();
const json=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function POST_handler(request:NextRequest){
 let owner:string;try{owner=localOwner(request);}catch{return json({error:'Accedi a Lella per usare la voce.'},403);}
 if(!process.env.OPENAI_API_KEY)return json({error:'Configura OPENAI_API_KEY sul server.'},503);
 let sdp:string;try{const body=await limitedBody(request,64000);if(typeof body.sdp!=='string'||!body.sdp.startsWith('v=0')||!body.sdp.includes('m=audio'))throw Error();sdp=body.sdp;}catch{return json({error:'Connessione audio non valida.'},400);}
 const now=Date.now();for(const [key,time] of starts)if(now-time>60000)starts.delete(key);
 if(now-(starts.get(owner)||0)<15000)return json({error:'Attendi qualche secondo prima di richiamare.'},429);starts.set(owner,now);
 try{
 const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0,timeout:25000});
 const result=await client.live.create({session:{model:process.env.LELLA_VOICE_MODEL||'gpt-live-1',store:false,audio:{output:{voice:'marin'}},delegation:{type:'client'},instructions:'Sei la voce di Lella. Parla italiano salvo preferenza diversa. Risposte brevi. Delega ogni richiesta operativa, ricerca o domanda sulla conversazione al backend. Non hai accesso diretto al browser. Non dichiarare risultati prima della risposta del backend. Per password, OTP e pagamenti indica i moduli riservati nella chat; non chiederli a voce. Acquisti e invii richiedono le approvazioni nelle schede della chat. Un sì vocale non sostituisce tali controlli.'},transport:{type:'webrtc',sdp}});
 return json({sdp:result.transport.sdp});
 }catch(error){const status=error instanceof OpenAI.APIError?error.status:undefined;return json({error:status===401?'Chiave OpenAI non valida.':status===403||status===404?'GPT-Live non disponibile per questo progetto OpenAI.':status===429?'Credito o limite OpenAI raggiunto.':'Connessione vocale non riuscita. Puoi continuare a scrivere.',code:status||502},502);}
}
export const POST=withStore(POST_handler);
