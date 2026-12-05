import {withStore} from '../../../lib/runtime/request-store';
import {restoreHandoffCards} from '../../../lib/browser-handoff-restore';
import {prepareDocuments} from '../../../lib/browser-documents';
import {phoneInteraction} from '../../../lib/phone-harness/session';
import {preparePersonalForm,submitPersonalForm} from '../../../lib/browser-personal-form';
import {inThread} from '../../../lib/thread-scope';
import {localOwner} from '../../../lib/runtime/access';
import {allowedOrigin} from '../../../lib/runtime/auth';
import {browserInteraction} from '../../../lib/browser-interaction';
import {approvals,approveAction,cancelApproval} from '../../../lib/browser-approval';
import {listJobs,continueBrowserBudget,cancelBrowserJob,recoverInterruptedJobs} from '../../../lib/agent/task-journal';
import {listVault,deleteVault} from '../../../lib/agent/secure-store';
import {needsCardEntry,preparePayment,fillPayment,rememberPayment,listPayments,deletePayment,preferPayment} from '../../../lib/browser-payment';
import {prepareAuth,submitAuth} from '../../../lib/browser-auth';
import {NextRequest,NextResponse} from 'next/server';
import {ownedBrowserSession,browserSession,createBrowser,closeBrowser,closeOwnedBrowser,readBrowser,resumeBrowser,restoreOwnerSessions} from '../../../lib/browser-session';
export const runtime='nodejs';
async function POST_handler(request:NextRequest){
 const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
 const origin=request.headers.get('origin');
 if(!allowedOrigin(origin,request.headers.get('host')))return json({error:'Accesso consentito solo dal sito locale.'},403);
 let body;try{const raw=await request.text();if(raw.length>4096)return json({error:'Richiesta troppo grande.'},413);body=JSON.parse(raw);}catch{return json({error:'Richiesta non valida.'},400);}
 if(!body||!['restore-cards','session-state','frame','download-document','input','take-control','start','stop','open','read','resume','auth-prepare','auth-submit','personal-submit','payment-prepare','payment-fill','state','approve','cancel-approval','vault-delete','payment-delete','payment-prefer','continue-budget','cancel-task'].includes(body.action))return json({error:'Azione non valida.'},400);
 if(['start','open'].includes(body.action))return json({error:'Il browser viene avviato solo dal router per una richiesta che lo richiede.'},409);
 if(request.headers.get('x-lella-client-transport')==='insecure-lan'&&['restore-cards','session-state','frame','download-document','input','take-control','resume','auth-prepare','auth-submit','personal-submit','payment-prepare','payment-fill','approve','continue-budget','cancel-task'].includes(body.action))return json({error:'HTTPS richiesto per accessi e approvazioni.'},403);
 let token:string;try{token=localOwner(request);}catch{return json({error:'Sessione richiesta'},401);}
 try{
 if(!token)return json({error:'Sessione richiesta'},401);
 if(body.action==='restore-cards'){
  if(typeof body.threadId!=='string'||body.threadId.length>200||!Array.isArray(body.taskIds)||body.taskIds.length>10||body.taskIds.some((id:unknown)=>typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)))return json({error:'Richiesta non valida.'},400);
  return json({cards:await restoreHandoffCards(token,body.threadId,body.taskIds)});
 }
 if(body.action==='state')recoverInterruptedJobs(token);
 if(body.action==='state')return json({jobs:listJobs(token).filter(j=>!body.threadId||inThread(j,body.threadId)).map(j=>({id:j.id,goal:j.input.goal,status:j.status,state:j.state,lifecycle:j.lifecycle,result:j.result,verification:j.verification,budgetStopped:j.budgetStopped,usage:j.usage,limits:j.limits,outcome:j.outcome,updated:j.updated})),approvals:approvals(token).filter(a=>!body.threadId||inThread(a,body.threadId)),vault:body.threadId&&body.threadId!=='main'?[]:listVault(token),payments:body.threadId&&body.threadId!=='main'?[]:listPayments(token)});
 if(['continue-budget','cancel-task'].includes(body.action)){const job=listJobs(token).find(j=>j.id===body.id&&inThread(j,body.threadId));if(!job)return json({error:'Attività non trovata.'},404);if(body.action==='continue-budget')return json({job:continueBrowserBudget(token,job.id)});cancelBrowserJob(token,job.id);if(job.sessionKey)await closeBrowser(job.sessionKey);return json({cancelled:true});}
 if(body.action==='approve'){const approval=await approveAction(token,body.id);if(body.rememberPayment===true&&approval.order&&['submitted','confirmed'].includes(approval.status))rememberPayment(token,new URL(approval.url).origin,approval.order.payment);return json({approval});}
 if(body.action==='cancel-approval')return json({approval:cancelApproval(token,body.id)});
 if(body.action==='payment-prefer'){preferPayment(token,body.id);return json({updated:true});}
 if(body.action==='payment-delete'){deletePayment(token,body.id);return json({deleted:true});}
 if(body.action==='vault-delete'){deleteVault(token,body.id);return json({deleted:true});}
 if(typeof body.liveUrl==='string'&&new URL(body.liveUrl).pathname.startsWith('/api/phone-harness/view/'))return json(await phoneInteraction(token,body));
 // Hot-path input/frame polling must not reconnect unrelated saved computers.
 if(typeof body.liveUrl!=='string'||!ownedBrowserSession(token,body.liveUrl)?.browser.isConnected())await restoreOwnerSessions(token,typeof body.liveUrl==='string'?body.liveUrl:undefined);
 if(['session-state','frame','download-document','input','take-control','resume'].includes(body.action))return json(await browserInteraction(token,body));
 if(body.action==='payment-prepare')return json(await preparePayment(token,body.liveUrl));
 if(body.action==='payment-fill')return json(await fillPayment(token,body.challengeId,body.values));
 if(body.action==='personal-submit')return json(await submitPersonalForm(token,body.challengeId,body.values,body.remember===true));
 if(body.action==='auth-prepare'){
 const personal=await preparePersonalForm(token,body.liveUrl);if(personal)return json(personal);
 const documents=await prepareDocuments(token,body.liveUrl);if(documents)return json(documents);
 const session=ownedBrowserSession(token,body.liveUrl);
 const page=session?.browser.contexts()[0]?.pages().at(-1);
 if(session?.awaitingLogin&&!session.manual&&page&&await needsCardEntry(page))return json(await preparePayment(token,body.liveUrl));
 return json(await prepareAuth(token,body.liveUrl));
 }
 if(body.action==='auth-submit'){const result=await submitAuth(token,body.challengeId,body.values,body.remember===true);return json({submitted:true,...result});}
 if(body.action==='start'){
 const existing=browserSession(token);if(existing)return json({liveUrl:existing.liveUrl});
 const session=await createBrowser();const response=json({liveUrl:session.liveUrl});response.cookies.set('lella-browser',session.token,{httpOnly:true,sameSite:'strict',path:'/',maxAge:600});return response;
 }
 if(body.action==='resume'){if(typeof body.liveUrl!=='string')return json({error:'Sessione richiesta'},400);resumeBrowser(token,body.liveUrl);return json({resumed:true});}
 if(body.action==='stop'){if(typeof body.liveUrl==='string')await closeOwnedBrowser(token,body.liveUrl);else await closeBrowser(token);return json({closed:true});}
 if(body.action==='open'&&(typeof body.url!=='string'||body.url.length>2048))return json({error:'Indirizzo non valido.'},400);
 return json(await readBrowser(token,body.action==='open'?body.url:undefined));
 }catch(error){const message=error instanceof Error?error.message:'';const safe=['Controllo cambiato','Documento non recuperato','Orgo:','Phone Harness:','Modulo riservato:','Configura ','Sessione scaduta','Browser non raggiungibile','Usa un indirizzo','Gli indirizzi privati','Lella sta ancora','Attiva prima','HTTPS richiesto','Comando non valido','Posizione non valida','Testo non valido','Tasto non valido','Scorrimento non valido'];return json({error:safe.some(s=>message.startsWith(s))?message:'Browser non disponibile. Verifica configurazione, credito e limiti Browserbase, oppure riprova.'},502);}
}
export const POST=withStore(POST_handler);
