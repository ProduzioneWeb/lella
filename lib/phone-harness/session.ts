import {androidOperation,type AndroidGrant} from './android';
import {discoverPhoneGrant} from './cloud';
import {randomBytes} from 'node:crypto';
import {getSecure,putSecure} from '../agent/secure-store';
export type PhoneGrant={kind?:'control';url:string;token:string;expires:number}|AndroidGrant;
type PhoneSession={id:string;thread:string;expires:number;manual:boolean;bounds?:{x:number;y:number;w:number;h:number}};
const queues=new Map<string,Promise<unknown>>();
export function validateGrant(value:PhoneGrant){
 if(value.kind==='adb'){if(!/^[a-zA-Z0-9.-]+$/.test(value.host)||!value.host.endsWith('.phone-harness.com')||!Number.isInteger(value.port)||value.port<1||value.port>65535||!/^[-a-zA-Z0-9_]+$/.test(value.code)||!Number.isFinite(value.expires)||value.expires<=Date.now())throw Error('Phone Harness: grant Android non valido.');return value;}
 const url=new URL(value.url);
 if(url.protocol!=='https:'||!url.hostname.endsWith('.phone-harness.com')||url.port||url.username||url.password||url.search||url.hash||typeof value.token!=='string'||value.token.length<16||!Number.isFinite(value.expires)||value.expires<=Date.now())throw Error('Phone Harness: grant HTTPS non valido o scaduto.');
 return value;
}
function grant(owner:string){const value=getSecure<PhoneGrant>(owner,'phone-harness-grant');if(!value)throw Error('Phone Harness: collega un telefono cloud prima di continuare.');return validateGrant(value);}
async function op(owner:string,name:string,kw:Record<string,unknown>={}){
 const credentials=grant(owner);
 if(credentials.kind==='adb')return androidOperation(credentials,name,kw);
 const response=await fetch(credentials.url.replace(/\/$/,'')+'/op',{method:'POST',redirect:'error',headers:{authorization:'Bearer '+credentials.token,'content-type':'application/json','user-agent':'phone-harness-cli'},body:JSON.stringify({op:name,kw}),signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error(`Phone Harness: operazione non riuscita (${response.status}).`);
 const text=await response.text();if(text.length>16000000)throw Error('Phone Harness: risposta troppo grande.');
 const body=JSON.parse(text);if(!('result' in body))throw Error('Phone Harness: risposta non valida.');return body.result;
}
export async function attachPhone(owner:string,thread:string){
 let credentials:PhoneGrant;try{credentials=grant(owner);}catch{credentials=validateGrant(await discoverPhoneGrant(owner));putSecure(owner,'phone-harness-grant',credentials);}const previous=getSecure<PhoneSession>(owner,'phone-harness-session');
 if(previous&&previous.expires>Date.now()&&previous.thread!==thread)throw Error('Phone Harness: telefono già utilizzato in un’altra chat.');
 const session=previous&&previous.expires>Date.now()?previous:{id:randomBytes(16).toString('hex'),thread,expires:credentials.expires,manual:false};
 // A real provider observation must succeed before publishing a card.
 await op(owner,'screen.bounds');putSecure(owner,'phone-harness-session',session);
 return {liveUrl:'http://127.0.0.1:3000/api/phone-harness/view/'+session.id,status:'connected',instruction:'The phone is embedded in the browser card. User-controlled input is supported; autonomous phone actions are not enabled.'};
}
function sessionFor(owner:string,liveUrl:unknown){
 const session=getSecure<PhoneSession>(owner,'phone-harness-session');let id='';try{id=new URL(String(liveUrl)).pathname.match(/^\/api\/phone-harness\/view\/([a-f0-9]{32})$/)?.[1]||'';}catch{}
 if(!session||session.id!==id||session.expires<=Date.now())throw Error('Phone Harness: sessione scaduta o non disponibile.');return session;
}
export async function phoneInteraction(owner:string,input:Record<string,unknown>){
 const previous=queues.get(owner)||Promise.resolve();
 const work=previous.catch(()=>{}).then(async()=>{
 const session=sessionFor(owner,input.liveUrl);const save=()=>putSecure(owner,'phone-harness-session',session);
 if(input.action==='stop'){session.expires=0;session.manual=false;save();return {closed:true};}
 if(input.action==='take-control'){session.manual=true;save();return {manual:true};}
 if(input.action==='resume'){session.manual=false;save();return {resumed:true};}
 if(input.action==='frame'){
 const result=await op(owner,'screen.capture');const b=result?.bounds;
 if(!b||![b.x,b.y,b.w,b.h].every(Number.isFinite)||b.w<=0||b.h<=0||b.w>10000||b.h>10000||typeof result.png_b64!=='string'||!result.png_b64.startsWith('iVBORw0KGgo'))throw Error('Phone Harness: immagine non valida.');
 session.bounds=b;save();return {image:'data:image/png;base64,'+result.png_b64,width:b.w,height:b.h,site:'Phone Harness · telefono cloud',manual:session.manual};
 }
 if(input.action!=='input'||!session.manual)throw Error('Phone Harness: attiva prima il controllo manuale.');
 const b=session.bounds;if(!b)throw Error('Phone Harness: attendi la prima immagine.');
 if(input.kind==='click'){
 const {x,y}=input;if(typeof x!=='number'||typeof y!=='number'||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=b.w||y>=b.h)throw Error('Phone Harness: posizione non valida.');
 await op(owner,'input.tap',{x:x+b.x,y:y+b.y});
 }else if(input.kind==='text'){
 if(typeof input.text!=='string'||!input.text||input.text.length>1024)throw Error('Phone Harness: testo non valido.');
 try{await op(owner,'input.text',{s:input.text});}finally{input.text='';}
 }else if(input.kind==='scroll'){
 const dy=input.delta,dx=input.deltaX??0;if(typeof dy!=='number'||typeof dx!=='number'||!Number.isFinite(dy)||!Number.isFinite(dx)||Math.abs(dy)>800||Math.abs(dx)>800)throw Error('Phone Harness: scorrimento non valido.');
 await op(owner,'input.scroll',{x:b.x+b.w/2,y:b.y+b.h/2,dy,dx,steps:10});
 }else if(input.kind==='key'){
 const keys:Record<string,string>={Enter:'return',Backspace:'delete',Tab:'tab',Escape:'escape',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'space'};
 const key=keys[String(input.key)];if(!key)throw Error('Phone Harness: tasto non supportato.');await op(owner,'input.keys',{combo:key});
 }else throw Error('Phone Harness: comando non valido.');
 return {accepted:true};
 });queues.set(owner,work);try{return await work;}finally{if(queues.get(owner)===work)queues.delete(owner);}
}
export const phoneTool={name:'open_phone_session',description:'Connect an already configured Phone Harness cloud phone to the existing embedded browser card. Does not create a paid cloud device or execute autonomous phone actions. The user can operate the phone inside the card. Never claim a task was performed merely because the card opened. No passwords or tokens in tool arguments.',input_schema:{type:'object',properties:{},additionalProperties:false}};
