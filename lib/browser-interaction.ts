import {isBrowserPdf,saveBrowserPdf} from './browser-document';
import type {Page} from 'playwright-core';
import {activeBrowserPage} from './browser-active-page';
import {ownedBrowserSession,pauseForUser,resumeBrowser,persistOwnerSessions,saveLocalState,publicUrl} from './browser-session';

import {needsCardEntry} from './browser-payment';

// Browser input never enters chat, the task journal, the model or application logs.
const queues=new Map<string,Promise<unknown>>();
const frames=new Map<string,Promise<object>>();
export async function browserInteraction(owner:string,input:Record<string,unknown>){
 const liveUrl=typeof input.liveUrl==='string'?input.liveUrl:'';
 const session=ownedBrowserSession(owner,liveUrl);
 if(!session)throw Error('Sessione scaduta. Riprendi l’attività per aprirne una nuova.');
 const key=owner+'|'+session.id;
 // Capture is read-only. A slow screenshot must never hold mouse/keyboard
 // input hostage. Coalesce concurrent viewers to one capture per session.
 if(input.action==='frame'){
  const existing=frames.get(key);if(existing)return existing;
  const work=(async()=>{
   if(session.provider!=='local'&&session.provider!=='openbot'&&session.provider!=='orgo')throw Error('Questo controllo è disponibile nel browser locale.');
   const page=activeBrowserPage(session);if(!page)throw Error('Sessione scaduta.');
   const revision=session.controlRevision||0,manual=!!session.manual;
   const size=await interactionViewport(page);
   const image=await page.screenshot({scale:'css',type:'jpeg',quality:75,timeout:5000,...(!manual?{style:'input,textarea,[contenteditable=true]{color:transparent!important;text-shadow:none!important}'}:{})});
   const documentAvailable=await isBrowserPdf(page);
   if(ownedBrowserSession(owner,liveUrl)!==session||revision!==(session.controlRevision||0)||manual!==!!session.manual)throw Error('Controllo cambiato. Aggiorna la pagina del browser.');
   return {documentAvailable,image:'data:image/jpeg;base64,'+image.toString('base64'),width:size.width,height:size.height,site:page.url()==='about:blank'?'Caricamento…':new URL(page.url()).hostname,manual,controlRevision:revision};
  })();frames.set(key,work);try{return await work;}finally{if(frames.get(key)===work)frames.delete(key);}
 }
 const revision=session.controlRevision||0,previous=queues.get(key)||Promise.resolve();
 const work=previous.catch(()=>{}).then(async()=>{
 if(ownedBrowserSession(owner,liveUrl)!==session)throw Error('Sessione scaduta. Riprendi l’attività per aprirne una nuova.');
 if(input.action==='session-state')return {manual:!!session.manual,controlRevision:session.controlRevision||0,workerBusy:!!session.workerBusy,awaitingInput:!!session.awaitingLogin,paymentRequired:!!session.awaitingPayment,taskId:session.taskId};
 if(input.action==='take-control'){const result=await pauseForUser(owner,liveUrl);if(typeof input.viewportWidth==='number'&&Number.isInteger(input.viewportWidth)&&input.viewportWidth>=360&&input.viewportWidth<=1280)await activeBrowserPage(session)?.setViewportSize({width:input.viewportWidth,height:800});return result;}
 if(input.action==='resume'){
 // Observe liveness without reading credentials or changing the page. A lost
 // connection must not release the user's control or launch a replacement task.
 const page=activeBrowserPage(session);
 if(!session.browser.isConnected()||!page||page.isClosed()||!/^https?:/.test(page.url()))throw Error('Browser non raggiungibile. Il controllo resta in pausa; riprova quando la pagina è disponibile.');
 try{await page.locator('html').waitFor({state:'attached',timeout:5000});}catch{throw Error('Browser non raggiungibile. Il controllo resta in pausa; riprova quando la pagina è disponibile.');}
 if(session.provider==='local')await saveLocalState(session);
 const paymentRequired=await needsCardEntry(page);
 if(ownedBrowserSession(owner,liveUrl)!==session)throw Error('Sessione scaduta. Riprendi l’attività per aprirne una nuova.');
 const result=resumeBrowser(owner,liveUrl);
 if(paymentRequired){session.awaitingLogin=true;session.awaitingPayment=true;session.manualRequired=false;}
 persistOwnerSessions(owner);return {resumed:!paymentRequired,paymentRequired,...result};
 }
 if(session.provider!=='local'&&session.provider!=='openbot'&&session.provider!=='orgo')throw Error('Questo controllo è disponibile nel browser locale.');
 const page=activeBrowserPage(session);if(!page)throw Error('Sessione scaduta.');
 if(input.action==='download-document'){
 if(session.workerBusy)throw Error('Lella sta ancora navigando. Attendi prima di scaricare il documento.');
 try{return {file:await saveBrowserPdf(owner,page,publicUrl)};}catch{throw Error('Documento non recuperato. Riapri il PDF dal sito e riprova; controlla anche lo spazio disponibile.');}
 }
 if(!session.manual||!session.awaitingLogin||session.workerBusy)throw Error('Attiva prima il controllo manuale.');
 if(input.action!=='input')throw Error('Comando non valido.');
 if(revision!==(session.controlRevision||0)||((session.controlRevision!==undefined||input.controlRevision!==undefined)&&input.controlRevision!==(session.controlRevision||0)))throw Error('Controllo cambiato. Aggiorna la pagina del browser.');
 if(input.kind==='click'){
 const {x,y}=input,size=await interactionViewport(page);if(typeof x!=='number'||typeof y!=='number'||!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=size.width||y>=size.height)throw Error('Posizione non valida.');
 await page.mouse.click(x,y);
 }else if(input.kind==='drag'){
 const size=await interactionViewport(page);
 const {x,y,toX,toY}=input;
 if(![x,y,toX,toY].every(v=>typeof v==='number'&&Number.isFinite(v))||
    (x as number)<0||(x as number)>=size.width||(toX as number)<0||(toX as number)>=size.width||
    (y as number)<0||(y as number)>=size.height||(toY as number)<0||(toY as number)>=size.height)throw Error('Posizione non valida.');
 await page.mouse.move(x as number,y as number);await page.mouse.down();
 try{await page.mouse.move(toX as number,toY as number,{steps:8});}finally{await page.mouse.up();}
 }else if(input.kind==='text'){
 if(session.awaitingPayment||await needsCardEntry(page))throw Error('Inserisci i dati di pagamento direttamente nel browser del sito, non nel controllo remoto di Lella.');
 if(typeof input.text!=='string'||!input.text||input.text.length>1024)throw Error('Testo non valido.');
 if(new URL(page.url()).protocol!=='https:')throw Error('HTTPS richiesto sul sito per inserire dati.');
 await page.keyboard.insertText(input.text);input.text='';
 }else if(input.kind==='key'){
 if(typeof input.key!=='string'||!['Tab','Shift+Tab','Enter','Backspace','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Delete','Home','End','PageUp','PageDown','ControlOrMeta+A'].includes(input.key))throw Error('Tasto non valido.');await page.keyboard.press(input.key);
 }else if(input.kind==='scroll'){
 if(typeof input.delta!=='number'||!Number.isFinite(input.delta)||Math.abs(input.delta)>800)throw Error('Scorrimento non valido.');const dx=input.deltaX??0;if(typeof dx!=='number'||!Number.isFinite(dx)||Math.abs(dx)>800)throw Error('Scorrimento non valido.');if(typeof input.x==='number'&&typeof input.y==='number'){const size=await interactionViewport(page);if(!Number.isFinite(input.x)||!Number.isFinite(input.y)||input.x<0||input.y<0||input.x>=size.width||input.y>=size.height)throw Error('Posizione non valida.');await page.mouse.move(input.x,input.y);}await page.mouse.wheel(dx,input.delta);
 }else throw Error('Comando non valido.');
 return {accepted:true};
 });queues.set(key,work);try{return await work;}finally{if(queues.get(key)===work)queues.delete(key);}
}

// Reattaching over CDP loses Playwright's in-memory viewport metadata even
// though the browser keeps its actual window size. Do not reset the login page
// or reject pointer input simply because viewportSize() returns null.
async function interactionViewport(page:Page){
 const size=page.viewportSize()??await page.evaluate(()=>({width:window.innerWidth,height:window.innerHeight}));
 if(!Number.isFinite(size.width)||!Number.isFinite(size.height)||size.width<=0||size.height<=0)throw Error('Dimensioni del browser non disponibili. Riprova.');
 return size;
}
