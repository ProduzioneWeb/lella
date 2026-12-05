import {browserPageText} from './browser-observation';
import {activeBrowserPage} from './browser-active-page';
import {connectOrgo,releaseOrgo,orgoBinding} from './orgo/client';
import {computerId,connectComputer,stopComputer} from './openbot/client';
import {createServer} from 'node:net';
import {trackCheckoutNavigation} from './browser-checkout-recovery';
import {localBrowserHeadless} from './agent/browser-mode';
import {getSecure,putSecure} from './agent/secure-store';
import {observeControls} from './browser-controls';
import Browserbase from '@browserbasehq/sdk';
import {chromium, type Browser, type Page} from 'playwright-core';
import {createHash,randomBytes} from 'node:crypto';
import {lookup} from 'node:dns/promises';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

export type Session={activePageUrl?:string;id:string;cdpUrl?:string;contextId?:string;browser:Browser;liveUrl:string;expires:number;owner?:string;site?:string;awaitingLogin?:boolean;awaitingPayment?:boolean;manualRequired?:boolean;paymentEntryUrl?:string;provider?:'local'|'browserbase'|'openbot'|'orgo';manual?:boolean;controlRevision?:number;workerBusy?:boolean;taskId?:string};
const shared=globalThis as typeof globalThis & {lellaBrowserSessions?:Map<string,Session>};
const sessions=shared.lellaBrowserSessions??=new Map<string,Session>();
const client=()=>new Browserbase({apiKey:process.env.BROWSERBASE_API_KEY});
export async function publicUrl(value:string){
 const url=new URL(value);
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||(url.port&&!['80','443'].includes(url.port)))throw new Error('Usa un indirizzo web pubblico HTTP o HTTPS.');
 const addresses=await lookup(url.hostname,{all:true,family:4});
 if(!addresses.length||addresses.some(({address})=>{const [a,b]=address.split('.').map(Number);return a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&b===168||a===100&&b>=64&&b<=127||a===198&&[18,19].includes(b);}))throw new Error('Gli indirizzi privati non sono consentiti.');
 return url.href;
}
export function browserSession(token:string){const session=sessions.get(token)||[...sessions.values()].filter(s=>s.owner===token).at(-1);return session&&session.expires>Date.now()?session:null;}
export async function closeBrowser(token:string){
 const owned=[...sessions.entries()].filter(([,s])=>s.owner===token);if(owned.length){const results=await Promise.allSettled(owned.map(([key])=>closeBrowser(key)));if(results.some(r=>r.status==='rejected'))throw new Error('Session release failed');return;}
 const session=sessions.get(token);if(!session)return;
 if(session.provider==='local'){await saveLocalState(session).catch(()=>{});}else if(session.provider==='orgo'){if(session.owner)releaseOrgo(session.owner);}else if(session.provider==='openbot'){await stopComputer(session.id);}else await client().sessions.update(session.id,{status:'REQUEST_RELEASE',...(process.env.BROWSERBASE_PROJECT_ID?{projectId:process.env.BROWSERBASE_PROJECT_ID}:{})});
 if(session.owner)putSecure(session.owner,'sessions',(getSecure<StoredSession[]>(session.owner,'sessions')||[]).filter(s=>s.key!==token));
 sessions.delete(token);if(session.provider==='local')try{const control=await session.browser.newBrowserCDPSession();await control.send('Browser.close');}catch{/* Already disconnected or closed. */}await session.browser.close().catch(()=>{});
}
export function targetSessionKey(owner:string,site:string,account='default'){return createHash('sha256').update(JSON.stringify([owner,site,account])).digest('hex');}
async function persistedContext(key:string){
 const dir=process.env.VERCEL?path.join((await import('node:os')).tmpdir(),'lella-browser-contexts'):path.join(process.cwd(),'.local','browser-contexts');await mkdir(dir,{recursive:true,mode:0o700});const file=path.join(dir,key+'.json');
 try{return JSON.parse(await readFile(file,'utf8')).id as string;}catch{}
 const context=await client().contexts.create({...(process.env.BROWSERBASE_PROJECT_ID?{projectId:process.env.BROWSERBASE_PROJECT_ID}:{})});await writeFile(file,JSON.stringify({id:context.id}),{mode:0o600});return context.id;
}
export async function createBrowser(reservedToken?:string,scope?:{owner:string;site:string}){
 // Hosted deployments have no local Chrome: only Browserbase can run browser tasks there.
 if(process.env.VERCEL&&(process.env.LELLA_BROWSER_PROVIDER!=='browserbase'||!process.env.BROWSERBASE_API_KEY||!process.env.BROWSERBASE_PROJECT_ID))throw new Error('Il browser di Lella non è disponibile in questa versione online: serve un servizio Browserbase configurato. Posso comunque cercare e leggere pagine pubbliche.');
 if(process.env.LELLA_BROWSER_PROVIDER==='orgo')return createOrgoBrowser(reservedToken,scope);
 if(process.env.LELLA_BROWSER_PROVIDER==='openbot')return createOpenBotBrowser(reservedToken,scope);
 if(process.env.LELLA_BROWSER_PROVIDER!=='browserbase')return createLocalBrowser(reservedToken,scope);
 if(!process.env.BROWSERBASE_API_KEY)throw new Error('Configura BROWSERBASE_API_KEY e BROWSERBASE_PROJECT_ID in .env.local, poi riavvia il server.');
 const bb=client();const contextId=scope&&reservedToken?await persistedContext(reservedToken):undefined;const session=await bb.sessions.create({...(process.env.BROWSERBASE_PROJECT_ID?{projectId:process.env.BROWSERBASE_PROJECT_ID}:{}),api_timeout:600,keepAlive:true,browserSettings:{recordSession:false,logSession:false,...(contextId?{context:{id:contextId,persist:true}}:{}),viewport:{width:1280,height:800}}});
 try{
 const browser=await chromium.connectOverCDP(session.connectUrl);
 await browser.contexts()[0].route('**/*',async route=>{if(route.request().isNavigationRequest()){try{await publicUrl(route.request().url());}catch{await route.abort();return;}}await route.continue();});
 trackCheckoutNavigation(browser.contexts()[0]);
 const view=await bb.sessions.debug(session.id);
 const token=reservedToken||randomBytes(32).toString('hex');
 sessions.set(token,{provider:'browserbase',id:session.id,cdpUrl:session.connectUrl,browser,liveUrl:view.debuggerFullscreenUrl,expires:Date.now()+600000,owner:scope?.owner,site:scope?.site});
 if(scope)persistSession(token,sessions.get(token)!);
 const timer=setTimeout(()=>{void closeBrowser(token).catch(()=>{sessions.delete(token);});},600000);timer.unref();
 return {token,liveUrl:view.debuggerFullscreenUrl};
 }catch(error){await bb.sessions.update(session.id,{status:'REQUEST_RELEASE'}).catch(()=>{});throw error;}
}
/** Retry observation after a redirect, never replay the action that caused it. */
export async function readBrowser(token:string,url?:string){
 for(let attempt=0;;attempt++){
  try{return await readBrowserOnce(token,attempt===0?url:undefined);}
  catch(error){
   const message=error instanceof Error?error.message:'';
   if(attempt>=2||!/execution context was destroyed|cannot find context|frame was detached|frame has been detached|interrupted by another navigation|page changed during observation|target page, context or browser has been closed/i.test(message))throw error;
   const page=activeBrowserPage(browserSession(token));
   if(!page||page.isClosed())throw error;
   await page.waitForLoadState('domcontentloaded',{timeout:10000}).catch(()=>{});
   await page.waitForTimeout(150);
  }
 }
}
const documentStatus=new WeakMap<Page,number>();
const observedPages=new WeakSet<Page>();
async function readBrowserOnce(token:string,url?:string){
 const session=browserSession(token);if(!session)throw new Error('Sessione scaduta. Avvia un nuovo browser.');
 if(session.awaitingLogin)throw Error('Action required: attendi che l’utente completi l’accesso.');
 const context=session.browser.contexts()[0];const page=activeBrowserPage(session)||await context.newPage();
 if(!observedPages.has(page)){observedPages.add(page);page.on('response',response=>{if(response.request().isNavigationRequest()&&response.frame()===page.mainFrame())documentStatus.set(page,response.status());});}
 if(url&&url!==page.url()){await page.goto(await publicUrl(url),{waitUntil:'domcontentloaded',timeout:30000});}
 if(page.url()==='about:blank')return {url:page.url(),title:'Nuova scheda',text:'',links:[],controls:[]};
 const observedUrl=page.url();await publicUrl(observedUrl);
 const links=await page.locator('a[href]').evaluateAll(nodes=>nodes.filter(n=>(n as HTMLElement).getBoundingClientRect().height>0).map(n=>({text:(n.textContent||'').trim().slice(0,160),url:(n as HTMLAnchorElement).href})).filter(n=>n.text&&/^https?:/.test(n.url)).slice(0,100));
 const controls=await page.locator('button,[role="button"],input[type="button"]').evaluateAll(nodes=>nodes.filter(n=>(n as HTMLElement).getBoundingClientRect().height>0).map(n=>(n.textContent||(n as HTMLInputElement).value||'').trim()).filter(Boolean).slice(0,50));
 const snapshot={url:observedUrl,httpStatus:documentStatus.get(page),heading:await page.locator('h1').first().textContent({timeout:1000}).catch(()=>''),title:await page.title(),interactive:await observeControls(page),images:await page.locator('img').evaluateAll(nodes=>nodes.filter(n=>n.getBoundingClientRect().height>0).map(n=>({url:(n as HTMLImageElement).currentSrc,alt:(n as HTMLImageElement).alt})).filter(n=>/^https?:/.test(n.url)).slice(0,30)),fields:await page.locator('input:not([type=password]):not([type=hidden]),select').evaluateAll(nodes=>nodes.map(n=>({label:(n as HTMLInputElement).labels?.[0]?.textContent||n.getAttribute('aria-label')||'',type:n.getAttribute('type')||n.tagName.toLowerCase()})).filter(x=>x.label).slice(0,20)),controls,text:await browserPageText(page),links};
 if(page.url()!==observedUrl)throw Error('Page changed during observation');
 return snapshot;
}

// Click observed navigation targets, never a checkout, submission or authentication control.
export async function clickBrowserNavigation(token:string,label:string){
 const name=label.trim();if(!name||name.length>200)throw new Error('Navigation requires an observed label.');
 if(/paga|pay\b|acquista|buy\b|conferma|confirm|submit|invia|cancella|delete|elimina|annulla prenotazione/i.test(name))throw new Error('Questo controllo richiede autenticazione o approvazione e non è una semplice navigazione.');
 const session=browserSession(token);if(!session)throw new Error('Sessione scaduta.');
 if(session.awaitingLogin)throw Error('Action required: browser in pausa.');
 const context=session.browser.contexts()[0],page=activeBrowserPage(session)!;
 const exact=new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i');
 const candidates=page.getByRole('link',{name:exact}).or(page.getByRole('button',{name:exact}));
 const visible=[];for(const candidate of await candidates.all())if(await candidate.isVisible()&&await candidate.isEnabled())visible.push(candidate);
 if(visible.length>1){const hrefs=await Promise.all(visible.map(v=>v.getAttribute('href')));if(hrefs[0]&&hrefs.every(h=>h===hrefs[0]))visible.splice(1);}
 if(visible.length!==1)throw new Error('Controllo assente o ambiguo: rileggi la pagina e scegli un’etichetta univoca.');
 const target=visible[0];
 const info=await target.evaluate(node=>({tag:node.tagName,href:node.getAttribute('href'),form:!!node.closest('form')||node.hasAttribute('form'),type:node.getAttribute('type')}));
 if(info.href){const url=new URL(info.href,page.url());if(/logout|signout|delete|remove|checkout|payment|confirm|submit/i.test(url.pathname+url.search))throw new Error('Destinazione con effetti esterni non consentita.');await publicUrl(url.href);}
 else{
 if(info.form||info.type==='submit')throw new Error('Invio modulo non consentito.');
 if(!/^(procedi senza registrazione|continua senza registrazione|accedi senza registrazione|continua come ospite|accesso senza registrazione|prenota un appuntamento|vai al servizio|accedi al servizio|avanti|indietro|next|back|menu|chiudi|close|rifiuta tutti|solo necessari|reject all|servizi|documenti|carta d.identit.*|accedi|entra con spid|entra con cie|sign in|log in|login|scegli.*identit.*)$/i.test(name))throw new Error('Il pulsante non è riconosciuto come semplice navigazione. Usa un link osservato o segnala il blocco.');
 }
 const popup=page.waitForEvent('popup',{timeout:2500}).catch(()=>null);
 await target.scrollIntoViewIfNeeded();await target.click({timeout:10000});
 const next=await popup;await (next||page).waitForLoadState('domcontentloaded',{timeout:15000}).catch(()=>{});
 return readBrowser(token);
}

export function resumeBrowser(owner:string,liveUrl:string){const session=[...sessions.values()].find(s=>s.owner===owner&&s.liveUrl===liveUrl&&s.expires>Date.now());if(!session||!session.awaitingLogin)throw Error('Sessione scaduta o non in attesa.');if(session.workerBusy)throw Error('Lella sta ancora terminando il passaggio.');session.awaitingLogin=false;session.awaitingPayment=false;session.manualRequired=false;session.manual=false;session.controlRevision=(session.controlRevision||0)+1;persistOwnerSessions(owner);return {taskId:session.taskId};}
export async function requestBrowserLogin(key:string){const session=browserSession(key);if(!session)throw Error('Sessione scaduta.');const page=activeBrowserPage(session)!;const text=(await Promise.all(page.frames().map(frame=>frame.locator('body').innerText().catch(()=>'')))).join(' ');if(!/spid|cieid|sign in|log in|accedi|autenticazione|password|\botp\b|verification code|codice di verifica|codice temporaneo|two.factor|2fa|one.time|approva.*telefono/i.test(text))throw Error('Nessun accesso o codice di verifica richiesto osservato nella pagina.');let fields=false;for(const frame of page.frames())for(const field of await frame.locator('input[type=password],input[type=email],input[autocomplete=username],input[autocomplete=one-time-code],input[autocomplete=webauthn],input[name=email]').all())if(await field.isVisible()&&await field.isEnabled())fields=true;if(!fields&&!/approva.*(?:telefono|app)|approve.*(?:phone|app)|codice di verifica|verification code/i.test(text))throw Error('Navigate to the actual credential or verification form before requesting login; a homepage login link is not a login wall.');session.awaitingLogin=true;persistSession(key,session);return {url:page.url(),title:await page.title(),text:'Action required: accesso o verifica richiesti. La sessione è in pausa.',links:[],controls:[]};}
export async function fillBrowserField(key:string,label:string,value:string){const session=browserSession(key);if(!session||session.awaitingLogin)throw Error('Sessione scaduta o in attesa di accesso.');const page=activeBrowserPage(session)!;if(!/comune|città|city|località|ufficio|sede|data|date|servizio|search|cerca/i.test(label)||/password|codice|otp|email|telefono|name|nome|cognome|carta|documento|fiscale/i.test(label))throw Error('Sono supportati solo filtri non sensibili: città, sede, data e ricerca.');const target=page.getByLabel(label,{exact:true});if(await target.count()!==1||!await target.isVisible())throw Error('Campo non univoco o non visibile.');const info=await target.evaluate(n=>({tag:n.tagName,type:n.getAttribute('type'),autocomplete:n.getAttribute('autocomplete')}));if(/password|hidden|file|email|tel/.test(info.type||'')||/password|cc-|one-time/.test(info.autocomplete||''))throw Error('Campo riservato al percorso sicuro.');if(info.tag==='SELECT')await target.selectOption({label:value});else if(info.tag==='INPUT'||info.tag==='TEXTAREA')await target.fill(value);else throw Error('Controllo non supportato.');return readBrowser(key);}

export function existingTargetKey(owner:string,url:string){return [...sessions.entries()].find(([,s])=>s.owner===owner&&s.expires>Date.now()&&(s.site===new URL(url).hostname||s.browser.contexts()[0]?.pages().some(p=>{try{return new URL(p.url()).hostname===new URL(url).hostname;}catch{return false;}})))?.[0];}

export function ownedBrowserSession(owner:string,liveUrl:string){return [...sessions.values()].find(s=>!!owner&&s.owner===owner&&s.liveUrl===liveUrl&&s.expires>Date.now());}

type StoredSession=Omit<Session,'browser'|'workerBusy'>&{key:string;owner:string};
export function persistSession(key:string,session:Session){if(!session.owner)return;const entries=getSecure<StoredSession[]>(session.owner,'sessions')||[];putSecure(session.owner,'sessions',[...entries.filter(s=>s.key!==key&&s.expires>Date.now()),{key,activePageUrl:activeBrowserPage(session)?.url(),cdpUrl:session.cdpUrl,contextId:session.contextId,provider:session.provider,manual:session.manual,controlRevision:session.controlRevision,taskId:session.taskId,id:session.id,liveUrl:session.liveUrl,expires:session.expires,owner:session.owner,site:session.site,awaitingLogin:session.awaitingLogin,awaitingPayment:session.awaitingPayment,manualRequired:session.manualRequired}]);}
const restoring=new Map<string,Promise<void>>();
export async function restoreOwnerSessions(owner:string,liveUrl?:string){if(!owner)return;const running=restoring.get(owner);const work=(async()=>{if(running)await running;for(const saved of getSecure<StoredSession[]>(owner,'sessions')||[]){if(saved.owner!==owner||(liveUrl&&saved.liveUrl!==liveUrl)||saved.expires<Date.now()||sessions.get(saved.key)?.browser.isConnected()||sessions.get(saved.key)?.workerBusy)continue;try{if(saved.provider==='orgo'){
 if(orgoBinding(owner).computerId!==saved.id)continue;
 const connected=await connectOrgo(owner,true);await configureOpenBot(connected.browser);for(const page of connected.browser.contexts()[0].pages())await page.setViewportSize({width:1280,height:800});
 sessions.set(saved.key,{...saved,browser:connected.browser,expires:Math.min(saved.expires,connected.expires)});continue;
 }if(saved.provider==='openbot'){
 if(saved.id!==computerId(owner,saved.key))continue;
 const browser=await connectComputer(saved.id,true);
 await configureOpenBot(browser);
 // A replaced container cannot preserve an in-flight page; never silently replay.
 if(!browser.contexts()[0]?.pages().some(p=>p.url()!=='about:blank')){await browser.close();continue;}
 sessions.set(saved.key,{...saved,browser});const timer=setTimeout(()=>{void closeBrowser(saved.key).catch(()=>sessions.delete(saved.key));},Math.max(1,saved.expires-Date.now()));timer.unref();continue;
 }if(saved.provider==='local'){
 // Reconnect only to the original browser and context. Never replace an interrupted workflow with a homepage.
 if(!saved.cdpUrl||!saved.contextId||!/^ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\//.test(saved.cdpUrl))continue;
 const connection=await chromium.connectOverCDP(saved.cdpUrl,{timeout:5000});let context;
 for(const candidate of connection.contexts())for(const page of candidate.pages()){const probe=await candidate.newCDPSession(page);try{const info=await probe.send('Target.getTargetInfo');if(info.targetInfo.browserContextId===saved.contextId)context=candidate;}finally{await probe.detach();}}
 if(!context){await connection.close();continue;}
 // CDP attaches incognito pages through a default-context facade. Read cookies
 // with the original browserContextId rather than that facade's default cookie jar.
 const protocol=await connection.newBrowserCDPSession();
 const retained=new Proxy(context,{get(target,key){
  const cookies=async()=>{const result=await protocol.send('Storage.getCookies',{browserContextId:saved.contextId});return result.cookies.map(({name,value,domain,path,expires,httpOnly,secure,sameSite})=>({name,value,domain,path,expires,httpOnly,secure,sameSite:sameSite||'Lax' as const}));};
  if(key==='cookies')return cookies;
  if(key==='storageState')return async()=>({...await target.storageState(),cookies:await cookies()});
  const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;
 }});const browser=new Proxy(connection,{get(target,key){if(key==='contexts')return ()=>[retained];const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
 await retained.route('**/*',async route=>{try{await publicUrl(route.request().url());await route.continue();}catch{await route.abort();}});trackCheckoutNavigation(retained);
 sessions.set(saved.key,{...saved,browser});const timer=setTimeout(()=>{void closeBrowser(saved.key);},Math.max(1,saved.expires-Date.now()));timer.unref();continue;
 }const remote=await client().sessions.retrieve(saved.id);if(remote.status!=='RUNNING'||!remote.connectUrl)continue;const browser=await chromium.connectOverCDP(remote.connectUrl);await browser.contexts()[0].route('**/*',async route=>{if(route.request().isNavigationRequest()){try{await publicUrl(route.request().url());}catch{await route.abort();return;}}await route.continue();});sessions.set(saved.key,{...saved,cdpUrl:remote.connectUrl,browser});}catch{/* Preserve checkpoint and fail closed when the original session cannot be reattached. */}}})();restoring.set(owner,work);try{await work;}finally{if(restoring.get(owner)===work)restoring.delete(owner);}}

export function persistOwnerSessions(owner:string){for(const [key,session] of sessions)if(session.owner===owner)persistSession(key,session);}

export async function closeOwnedBrowser(owner:string,liveUrl:string){const entry=[...sessions.entries()].find(([,s])=>s.owner===owner&&s.liveUrl===liveUrl);if(!entry)throw Error("Sessione scaduta o non disponibile.");await closeBrowser(entry[0]);}

export async function saveLocalState(session:Session){
 if(session.owner&&session.site){const state=await session.browser.contexts()[0].storageState();putSecure(session.owner,'local-context:'+session.site,state);}
}
async function createLocalBrowser(reservedToken?:string,scope?:{owner:string;site:string}){
 const token=reservedToken||randomBytes(32).toString('hex'),id=randomBytes(24).toString('hex');
 const debugPort=await new Promise<number>((resolve,reject)=>{const server=createServer();server.once('error',reject);server.listen(0,'127.0.0.1',()=>{const address=server.address();if(!address||typeof address==='string'){server.close();reject(Error('No debugging port'));return;}server.close(error=>error?reject(error):resolve(address.port));});});
 const browser=await chromium.launch({env:{},channel:process.env.LELLA_CHROME_CHANNEL||'chrome',headless:localBrowserHeadless(scope?.site),args:['--remote-debugging-address=127.0.0.1',`--remote-debugging-port=${debugPort}`]});
 try{
 const debugInfo=await fetch(`http://127.0.0.1:${debugPort}/json/version`,{signal:AbortSignal.timeout(5000)}).then(r=>r.json()) as {webSocketDebuggerUrl?:string};const cdpUrl=debugInfo.webSocketDebuggerUrl;if(!cdpUrl)throw Error('Browser debugging endpoint unavailable');
 const storageState=scope?getSecure<Awaited<ReturnType<import('playwright-core').BrowserContext['storageState']>>>(scope.owner,'local-context:'+scope.site):undefined;
 const context=await browser.newContext({viewport:{width:1280,height:800},...(storageState?{storageState}:{}),acceptDownloads:false,serviceWorkers:'block'});
 trackCheckoutNavigation(context);
 await context.route('**/*',async route=>{try{await publicUrl(route.request().url());await route.continue();}catch{await route.abort();}});
 const initialPage=await context.newPage();const probe=await context.newCDPSession(initialPage);const contextId=(await probe.send('Target.getTargetInfo')).targetInfo.browserContextId;await probe.detach();const liveUrl='http://127.0.0.1:3000/api/browser/local/'+id;
 const session:Session={provider:'local',id,cdpUrl,contextId,browser,liveUrl,expires:Date.now()+3600000,owner:scope?.owner,site:scope?.site};sessions.set(token,session);persistSession(token,session);
 const timer=setTimeout(()=>{void closeBrowser(token).catch(()=>sessions.delete(token));},3600000);timer.unref();return {token,liveUrl};
 }catch(error){await browser.close();throw error;}
}
export async function pauseForUser(owner:string,liveUrl:string){
 const session=ownedBrowserSession(owner,liveUrl);if(!session)throw Error('Sessione scaduta. Riprendi l’attività per aprirne una nuova.');
 if(session.workerBusy)throw Error('Lella sta ancora terminando il passaggio. Riprova tra poco.');
 if(!session.manual||session.controlRevision===undefined)session.controlRevision=(session.controlRevision||0)+1;session.manual=true;session.awaitingLogin=true;persistOwnerSessions(owner);if(session.provider==='local')await saveLocalState(session);
 return {manual:true,controlRevision:session.controlRevision,taskId:session.taskId};
}
export function requestManualHandoff(owner:string,session:Session){session.awaitingLogin=true;session.manualRequired=true;session.manual=false;persistOwnerSessions(owner);}

async function configureOpenBot(browser:Browser){
 const context=browser.contexts()[0];if(!context)throw Error('OpenBot browser context unavailable');
 await context.route('**/*',async route=>{try{await publicUrl(route.request().url());await route.continue();}catch{await route.abort();}});
 trackCheckoutNavigation(context);
}
async function createOpenBotBrowser(reservedToken?:string,scope?:{owner:string;site:string}){
 if(!scope?.owner)throw Error('OpenBot requires an authenticated owner');
 const token=reservedToken||randomBytes(32).toString('hex');const id=computerId(scope.owner,token);
 const browser=await connectComputer(id);
 try{
 await configureOpenBot(browser);
 const liveUrl='http://127.0.0.1:3000/api/browser/local/'+id;
 const session:Session={provider:'openbot',id,browser,liveUrl,expires:Date.now()+3600000,owner:scope.owner,site:scope.site};
 sessions.set(token,session);persistSession(token,session);
 const timer=setTimeout(()=>{void closeBrowser(token).catch(()=>sessions.delete(token));},3600000);timer.unref();
 return {token,liveUrl};
 }catch(error){await browser.close();throw error;}
}

async function createOrgoBrowser(reservedToken?:string,scope?:{owner:string;site:string}){
 if(!scope?.owner)throw Error('Orgo: account richiesto.');
 // One computer per owner; never share an authenticated desktop across unrelated tasks.
 if([...sessions.values()].some(s=>s.provider==='orgo'&&s.owner===scope.owner&&s.expires>Date.now()))throw Error('Orgo: un’altra attività usa già questo computer. Riprendi o termina quella sessione.');
 const token=reservedToken||randomBytes(32).toString('hex');
 const {browser,id,expires}=await connectOrgo(scope.owner);
 try{
 await configureOpenBot(browser);for(const page of browser.contexts()[0].pages())await page.setViewportSize({width:1280,height:800});
 const liveUrl='http://127.0.0.1:3000/api/browser/local/'+randomBytes(24).toString('hex');
 const session:Session={provider:'orgo',id,browser,liveUrl,expires,owner:scope.owner,site:scope.site};
 sessions.set(token,session);persistSession(token,session);
 const timer=setTimeout(()=>{void closeBrowser(token).catch(()=>sessions.delete(token));},Math.max(1,expires-Date.now()));timer.unref();
 return {token,liveUrl};
 }catch(error){await browser.close().catch(()=>{});releaseOrgo(scope.owner);throw error;}
}
