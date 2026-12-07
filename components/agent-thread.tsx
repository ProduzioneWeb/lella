"use client";
import {useWorkspaceFetch,useWorkspace} from './workspace-context';
import {LellaOrb,ThinkingStatus} from "./lella-orb";
import {VoiceCall} from './voice-call';
import {PortalArtwork} from './portal-brand';
import {AttachmentPicker,AttachmentList,VoiceInput} from './composer-tools';
import type {AttachmentInfo} from '../lib/agent/attachments';
import {AccountActionCards} from './account-connections';
import {BrowserApprovalCard} from './browser-approval-card';
import {BackgroundActivity} from './background-activity';
import {BrowserRecovery} from './browser-recovery';
import type {BrowserApproval} from '../lib/browser-approval';

import {ensureOwnerSession} from '../lib/client-session';
import {copyText} from '../lib/copy-text';
import {clientId} from '../lib/client-id';
import {useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowUp,ArrowUpRight,ArrowLeft,ArrowRight,Bell,BriefcaseBusiness,CalendarDays,ChartNoAxesColumn,Check,ChevronRight,Cloud,FileText,Flame,Globe,Grid2X2,Layers,LockKeyhole,MessageCircle,Plus,Search,Settings,SquarePen,TrendingUp,X,Zap} from "lucide-react";
import {ChatResult} from "./chat-results";
import type {PublicReply} from "../lib/agent/responses";
import {upsertBrowserCard,type BrowserCard} from '../lib/browser-card-state';
import {BrowserPanel} from "./browser-panel";
import {Mascot} from "./mascot";
type View='home'|'chat'|'projects';

export function AgentThread({threadId,onFirstMessage,active=true}:{threadId:string;onFirstMessage:(text:string)=>void;active?:boolean}){
 const fetch=useWorkspaceFetch(),workspace=useWorkspace();

 type Message={attachmentIds?:string[];id:string;role:'user'|'assistant';content:string;displayContent?:string;hidden?:boolean;requestId?:string;response?:PublicReply};
 type Task={draft?:string;startedAt?:number;budgetTaskId?:string;text:string;status:string;launch:string;live:string;error?:string;running:boolean;actionRequired?:boolean;paymentRequired?:boolean;manualRequired?:boolean;approval?:BrowserApproval};
 const [attachments,setAttachments]=useState<AttachmentInfo[]>([]);const [uploading,setUploading]=useState(false);const [inputError,setInputError]=useState('');
 const [browserCards,setBrowserCards]=useState<BrowserCard[]>([]);
 const [cardsRestored,setCardsRestored]=useState('');
 const [tasks,setTasks]=useState<Record<string,Task>>({});
 const budgetRenewals=useRef(new Set<string>());
 const requests=useRef(new Map<string,AbortController>());const messagesRef=useRef<Message[]>([]);const session=useRef<Promise<void>|null>(null);
 const conversationId=useRef('');const queue=useRef<{id:string;content:string}[]>([]);const queueTimer=useRef<ReturnType<typeof setTimeout>|null>(null);const lastSent=useRef({text:'',at:0});const batches=useRef(new Map<string,{id:string;content:string}[]>());
 const busy=Object.values(tasks).some(t=>t.running);
 const updateTask=(id:string,patch:Partial<Task>)=>setTasks(old=>({...old,[id]:{...old[id],...patch}}));
 const [,setView]=useState<View>('chat');const [input,setInput]=useState('');const [messages,setMessages]=useState<Message[]>([]);const composer=useRef<HTMLTextAreaElement>(null);const conversation=useRef<HTMLDivElement>(null);
 const [draftReady,setDraftReady]=useState(false);
 useEffect(()=>{try{setInput(localStorage.getItem('lella-draft-'+threadId)||'');}catch{}setDraftReady(true);},[threadId]);
 useEffect(()=>{if(draftReady)try{localStorage.setItem('lella-draft-'+threadId,input);}catch{}},[input,threadId,draftReady]);
 const [loaded,setLoaded]=useState(false);const [selected,setSelected]=useState<Message|null>(null);const [feedback,setFeedback]=useState('');const pressTimer=useRef<ReturnType<typeof setTimeout>|null>(null);const actions=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  if(!loaded)return;
  let disposed=false;
  const key=`lella-handoffs:${workspace}:${threadId}`;
  void (async()=>{
   try{
    const saved=JSON.parse(sessionStorage.getItem(key)||'[]');
    const links:Array<{taskId:string;ownerId:string}>=Array.isArray(saved)?saved.filter(link=>typeof link?.taskId==='string'&&/^[a-f0-9]{32}$/.test(link.taskId)&&typeof link.ownerId==='string'&&messagesRef.current.some(message=>message.id===link.ownerId&&message.role==='user')).slice(-10):[];
    if(!links.length)return;
    const response=await fetch('/api/browser',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'restore-cards',threadId,taskIds:links.map(link=>link.taskId)})});
    if(!response.ok)return;
    const data=await response.json();
    if(disposed||!Array.isArray(data.cards))return;
    const restored:BrowserCard[]=data.cards.flatMap((card:Omit<BrowserCard,'ownerId'|'requestId'>)=>{
     const link=links.find(link=>link.taskId===card.taskId);
     return link?[{...card,running:false,ownerId:link.ownerId,requestId:link.ownerId}]:[];
    });
    setTasks(previous=>{const next={...previous};for(const card of restored)if(!next[card.ownerId])next[card.ownerId]={text:messagesRef.current.find(message=>message.id===card.ownerId)!.content,status:'',launch:'',live:card.live,running:false};return next;});
    setBrowserCards(previous=>[...previous,...restored.filter(card=>!previous.some(item=>item.taskId===card.taskId))]);
   }catch{/* Keep history usable when the original browser cannot be restored. */}
   finally{if(!disposed)setCardsRestored(key);}
  })();
  return()=>{disposed=true;};
 },[loaded,threadId,workspace,fetch]);
 useEffect(()=>{
  if(cardsRestored!==`lella-handoffs:${workspace}:${threadId}`)return;
  // Only opaque task/message IDs survive reload. Live URLs and form values stay off storage.
  try{sessionStorage.setItem(`lella-handoffs:${workspace}:${threadId}`,JSON.stringify(browserCards.filter(card=>card.taskId).slice(-10).map(({ownerId,taskId})=>({ownerId,taskId}))));}catch{}
 },[browserCards,cardsRestored,threadId,workspace]);
 useEffect(()=>{if(selected)actions.current?.showModal();else actions.current?.close();},[selected]);
 useEffect(()=>{let alive=true;conversationId.current=threadId;setLoaded(false);let cached:Message[]=[];try{const saved=JSON.parse(localStorage.getItem('lella-thread-'+threadId)||'[]');if(Array.isArray(saved))cached=saved;}catch{}messagesRef.current=cached;setMessages(cached);void (async()=>{try{await ensureOwnerSession();const response=await fetch('/api/threads?id='+encodeURIComponent(threadId));if(!response.ok)throw Error();const data=await response.json();if(alive&&Array.isArray(data.messages)){const ids=new Set(data.messages.map((m:Message)=>m.id));messagesRef.current=[...data.messages,...messagesRef.current.filter(m=>!ids.has(m.id))];setMessages(messagesRef.current);}}catch{if(alive)setFeedback('Cronologia sul server non disponibile. La copia locale resta accessibile.');}finally{if(alive)setLoaded(true);}})();return()=>{alive=false;};},[threadId]);
 useEffect(()=>{if(loaded){try{localStorage.setItem('lella-thread-'+threadId,JSON.stringify(messages));window.dispatchEvent(new Event('lella-messages'));void ensureOwnerSession().then(()=>fetch('/api/threads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:threadId,messages:messages.slice(-500)})})).then(r=>{if(!r.ok)setFeedback('Salvataggio sul server non riuscito; copia locale disponibile.');}).catch(()=>setFeedback('Salvataggio sul server non riuscito; copia locale disponibile.'));}catch{}}},[messages,loaded,threadId]);
 useEffect(()=>{const last=messages.at(-1);if(!active||!last||last.hidden)return;const viewport=conversation.current;if(!viewport)return;const message=document.getElementById(last.id);const top=last.role==='user'&&message?viewport.scrollTop+message.getBoundingClientRect().top-viewport.getBoundingClientRect().top:viewport.scrollHeight;viewport.scrollTo({top,behavior:'instant'});},[messages,active]);
 useEffect(()=>{if(active&&loaded&&messagesRef.current.length===0)composer.current?.focus({preventScroll:true});},[active,loaded]);
 const silentPanels=useRef(new Set<string>());const panelRequests=useRef(new Map<string,string>());
 useEffect(()=>{if(threadId!==(workspace==='business'?'work-main':'main'))return;const handler=(event:Event)=>{if((event as CustomEvent).detail.workspace!==workspace)return;const {text,panelId,prefill,displayText,silent}=(event as CustomEvent<{text:string;panelId?:string;prefill?:boolean;displayText?:string;silent?:boolean}>).detail;if(prefill){setInput(text);requestAnimationFrame(()=>composer.current?.focus({preventScroll:true}));return;}const id=clientId();if(panelId)panelRequests.current.set(id,panelId);if(silent)silentPanels.current.add(id);append({id,role:'user',content:text,displayContent:displayText,hidden:silent});void runTurn(text,id);};window.addEventListener('lella-panel-request',handler);return()=>window.removeEventListener('lella-panel-request',handler);},[threadId]);
 const creatingPanel=useRef(false);const [panelMode,setPanelMode]=useState(false);const chatDraft=useRef('');const inputRef=useRef(input);inputRef.current=input;const panelFollowup=useRef('');
 function cancelPanel(){creatingPanel.current=false;setPanelMode(false);setInput(chatDraft.current);requestAnimationFrame(()=>composer.current?.focus({preventScroll:true}));}
 useEffect(()=>{if(threadId!==(workspace==='business'?'work-main':'main'))return;const begin=(event:Event)=>{if((event as CustomEvent).detail?.workspace!==workspace)return;if(!creatingPanel.current){creatingPanel.current=true;setPanelMode(true);chatDraft.current=inputRef.current;setInput('');panelFollowup.current='';}requestAnimationFrame(()=>{composer.current?.focus({preventScroll:true});conversation.current?.scrollTo({top:conversation.current.scrollHeight,behavior:'instant'});});};window.addEventListener('lella-panel-compose',begin);return()=>window.removeEventListener('lella-panel-compose',begin);},[threadId]);
 function panelResult(id:string,response?:PublicReply,error?:string){const panelId=panelRequests.current.get(id);if(panelId){if(response?.sends.some(s=>s.type==='question'))panelFollowup.current=panelId;window.dispatchEvent(new CustomEvent('lella-panel-result',{detail:{workspace,panelId,response,error}}));panelRequests.current.delete(id);}}
 function append(message:Message){messagesRef.current=[...messagesRef.current,message];setMessages(messagesRef.current);}
 function continueTask(text:string,ownerId?:string){
 const id=clientId();if(ownerId)setBrowserCards(cards=>cards.map(card=>card.ownerId===ownerId?{...card,requestId:id,running:true,actionRequired:false,paymentRequired:false,manualRequired:false}:card));append({id,role:'user',content:text,hidden:true});void runTurn(text,id);
 }
 useEffect(()=>{const useFile=(event:Event)=>{const detail=(event as CustomEvent<{threadId:string;file:AttachmentInfo}>).detail;if(detail.threadId!==threadId)return;setAttachments(items=>[...items.filter(f=>f.id!==detail.file.id),detail.file].slice(-3));composer.current?.focus({preventScroll:true});};const deleted=(event:Event)=>setAttachments(items=>items.filter(file=>file.id!==(event as CustomEvent<{id:string}>).detail.id));window.addEventListener('lella-use-file',useFile);window.addEventListener('lella-file-deleted',deleted);return()=>{window.removeEventListener('lella-use-file',useFile);window.removeEventListener('lella-file-deleted',deleted);};},[threadId]);
 function ask(text:string,retryId?:string){
 if(retryId){void runTurn(text,retryId);return;}
 if(creatingPanel.current){creatingPanel.current=false;setPanelMode(false);setInput(chatDraft.current);window.dispatchEvent(new CustomEvent('lella-panel-create',{detail:{workspace,text}}));return;}
 if(busy||requests.current.size||queue.current.length)return;
 const sentAt=Date.now();if(lastSent.current.text===text&&sentAt-lastSent.current.at<8000)return;lastSent.current={text,at:sentAt};
 onFirstMessage(text);const id=clientId();if(panelFollowup.current){panelRequests.current.set(id,panelFollowup.current);panelFollowup.current='';}append({id,role:'user',content:text,attachmentIds:attachments.map(file=>file.id)});setAttachments([]);queue.current.push({id,content:text});updateTask(id,{text,status:'Ci penso…',draft:'',startedAt:Date.now(),launch:'',live:'',running:true});setInput('');setView('chat');
 if(queueTimer.current)clearTimeout(queueTimer.current);
 queueTimer.current=setTimeout(()=>{const turn=queue.current.splice(0);if(!turn.length)return;const last=turn.at(-1)!;batches.current.set(last.id,turn);for(const m of turn.slice(0,-1))updateTask(m.id,{running:false});void runTurn(last.content,last.id);},120);
 }
 async function runTurn(text:string,retryId?:string){
 const id=retryId||clientId();if(requests.current.has(id))return;
 const controller=new AbortController();requests.current.set(id,controller);
 const user:Message={id,role:'user',content:text};
 const history=silentPanels.current.has(id)?[user]:retryId?messagesRef.current.slice(0,messagesRef.current.findIndex(m=>m.id===id)+1):[...messagesRef.current,user];
 if(!retryId)append(user);
 updateTask(id,{text:messagesRef.current.find(m=>m.id===id)?.displayContent||text,status:'Ci penso…',draft:'',startedAt:Date.now(),launch:'',live:'',running:true,error:undefined,budgetTaskId:undefined});setView('chat');
 try{
 // Establish the owner cookie once before parallel requests, including the first two sends.
 await ensureOwnerSession();
 const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/x-ndjson'},body:JSON.stringify({requestId:id,conversationId:silentPanels.current.has(id)?`panel-${panelRequests.current.get(id)}`:conversationId.current||(conversationId.current=clientId()),turnMessages:batches.current.get(id)||[{id,content:text}],contextIds:history.filter(m=>m.role==='user').map(m=>m.id),messages:history.slice(-40).map((m,i,all)=>({role:m.role,content:m.content,...(i>=all.length-3&&m.attachmentIds?.length?{attachmentIds:m.attachmentIds}: {})}))}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(190000)])});
 if(!response.ok){const result=await response.json();throw new Error(result.error||'Richiesta non riuscita.');}
 let finished=false;
 const receive=(event:{type:string;text?:string;liveUrl?:string;taskId?:string;error?:string;response?:PublicReply;silent?:boolean;actionRequired?:boolean;paymentRequired?:boolean;manualRequired?:boolean;approval?:BrowserApproval})=>{
 if(event.type==='status')updateTask(id,{status:event.text});
 if(event.type==='draft'&&typeof event.text==='string')updateTask(id,{draft:event.text});
 if(event.type==='draft_reset')updateTask(id,{draft:''});
 if(event.type==='launch')updateTask(id,{launch:event.text});
 if(event.type==='browser'){setBrowserCards(cards=>upsertBrowserCard(cards,id,event));updateTask(id,{live:event.liveUrl});}
 if(event.type==='approval')updateTask(id,{approval:event.approval});
 if(event.type==='budget'&&event.taskId)updateTask(id,{budgetTaskId:event.taskId});
 if(event.type==='error')throw new Error(event.error);
 if(event.type==='superseded'){panelResult(id,undefined,'Richiesta sostituita.');finished=true;return;}
 if(event.type==='final'){
 if(event.silent){panelResult(id,undefined,'Nessun risultato da mostrare.');finished=true;return;}
 if(!event.response?.sends?.length)throw Error('Risposta incompleta. Riprova.');
 finished=true;panelResult(id,event.response);
 if(!messagesRef.current.some(m=>m.requestId===id))append({id:`answer-${id}`,requestId:id,role:'assistant',hidden:silentPanels.current.has(id),content:event.text||event.response.sends.map(s=>s.text).join(' '),response:event.response});
 }
 };
 if(response.headers.get('content-type')?.includes('application/json'))receive(await response.json());
 else{const reader=response.body!.getReader(),decoder=new TextDecoder();let buffer='';
 for(;;){const chunk=await reader.read();if(chunk.done)break;buffer+=decoder.decode(chunk.value,{stream:true});let newline;
 while((newline=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,newline);buffer=buffer.slice(newline+1);if(line.trim())receive(JSON.parse(line));}}
 if(buffer.trim())receive(JSON.parse(buffer));}
 if(!finished)throw Error('Connessione interrotta. Riprova.');
 }catch(error){panelResult(id,undefined,error instanceof Error?error.message:'Richiesta interrotta.');updateTask(id,{error:controller.signal.aborted?'Richiesta interrotta.':error instanceof TypeError&&/load failed|failed to fetch|network/i.test(error.message)?'Connessione al server interrotta. Riprova quando Lella è raggiungibile.':error instanceof Error?error.message:'Connessione interrotta.'});}
 finally{requests.current.delete(id);setBrowserCards(cards=>cards.map(card=>card.requestId===id?{...card,running:false}:card));updateTask(id,{running:false});}
 }
 async function retryTask(id:string,task:Task){
 if(requests.current.has(id)||task.running||budgetRenewals.current.has(id))return;
 if(!task.budgetTaskId){ask(task.text,id);return;}
 budgetRenewals.current.add(id);updateTask(id,{running:true});
 try{const response=await fetch('/api/browser',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'continue-budget',id:task.budgetTaskId,threadId})});if(!response.ok)throw Error('Impossibile rinnovare il budget. Riprova.');updateTask(id,{running:false,error:undefined,budgetTaskId:undefined});continueTask(`Riprendi attività ${task.budgetTaskId} dalla stessa sessione e verifica lo stato prima di continuare.`,id);}
 catch(error){updateTask(id,{running:false,error:error instanceof Error?error.message:'Impossibile continuare.'});}finally{budgetRenewals.current.delete(id);}
 }
 useEffect(()=>{if(active)window.dispatchEvent(new CustomEvent('lella-task-display',{detail:{workspace,status:Object.values(tasks).find(t=>t.running)?.status||''}}));},[tasks,active]);
 const lastAnswerId=[...messages].reverse().find(m=>m.role==='assistant'&&!m.hidden&&m.response?.sends.some(x=>x.type!=='fix'))?.id;
 const optionsMode=(id:string):'active'|'disabled'|'hidden'=>id!==lastAnswerId?'hidden':busy?'disabled':'active';
 function renderTask(id:string){const task=tasks[id];if(!task||silentPanels.current.has(id))return null;return (<div key={id}>{browserCards.filter(card=>card.ownerId===id).map(card=><BrowserPanel key={card.ownerId} manualRequired={card.manualRequired} paymentRequired={card.paymentRequired} actionRequired={card.actionRequired} onResume={(taskId,controlled)=>{continueTask(`${controlled?'Usa il browser controllato. ':''}${taskId||card.taskId?`Riprendi attività ${taskId||card.taskId}. `:''}Ho completato il passaggio manuale. Verifica lo stato attuale della stessa sessione e continua questa richiesta: ${task.text}`,card.ownerId);}} agentLive={card.live} agentBusy={card.running} onClose={()=>setBrowserCards(cards=>cards.filter(item=>item.ownerId!==card.ownerId))}/>)}<>{task.approval&&<BrowserApprovalCard approval={task.approval} onContinue={()=>continueTask(`Verifica l’esito dell’azione su ${task.approval?.site} e continua: ${task.text}. Non ripetere pagamenti senza controllare gli ordini.`)}/ >}{task.running&&<section className="aw-task-inline" aria-label="Attività in corso"><LellaOrb animated/><ThinkingStatus label={task.status||task.launch||'Lella sta lavorando…'} startedAt={task.startedAt} draft={task.draft}/><button type="button" className="aw-task-stop" aria-label="Interrompi attività" title="Interrompi" onClick={()=>{const request=requests.current.get(id);if(request)request.abort();else{queue.current=queue.current.filter(m=>m.id!==id);updateTask(id,{running:false});}}}><span aria-hidden="true">■</span></button></section>}{task.error&&<div className="aw-assistant aw-task-error"><LellaOrb/><div><strong>Lella</strong><p role="alert">{task.error}</p><button className="aw-result-action" disabled={task.running} onClick={()=>void retryTask(id,task)}>{task.budgetTaskId?'Continua con un nuovo budget':'Riprova'}</button>{task.budgetTaskId&&<p>Riprende la stessa attività e può consumare ulteriori crediti API.</p>}</div></div>}</></div>);}
 return (<><section aria-label="Conversazione con Lella" className={`aw-chat aw-show${!messages.length?' portal-empty-chat':''}${panelMode?' aw-panel-mode':''}`} onKeyDown={e=>{if(panelMode&&e.key==='Escape'){e.preventDefault();cancelPanel();}}}><div className="aw-conversation" ref={conversation} inert={panelMode}><div className="aw-day">Oggi</div><BrowserRecovery threadId={threadId} onResume={continueTask}/><AccountActionCards active={active} threadId={threadId}/><BackgroundActivity enabled={active} threadId={threadId} onResult={(id,response)=>{if(!messagesRef.current.some(m=>m.id===`background-${id}`))append({id:`background-${id}`,role:'assistant',content:response.sends.map(s=>s.text).join(' '),response});}}/>{!messages.length&&<div className="portal-empty-hero"><PortalArtwork large/><h1>Cosa vuoi fare oggi?</h1><p>Da dove iniziamo? Scrivimi cosa vuoi fare.</p></div>}
 {messages.map((message,i)=>message.hidden?<div key={message.id}>{renderTask(message.id)}</div>:message.role==='assistant'&&message.response?.sends.every(send=>send.type==='fix')?null:message.role==='user'?<div key={message.id} className="aw-request-group"><div id={message.id} className="aw-user-message" onContextMenu={e=>{e.preventDefault();setSelected(message);}} onTouchStart={()=>{pressTimer.current=setTimeout(()=>setSelected(message),600);}} onTouchMove={()=>{if(pressTimer.current)clearTimeout(pressTimer.current);}} onTouchEnd={()=>{if(pressTimer.current)clearTimeout(pressTimer.current);}}><p>{message.displayContent||message.content}</p></div>{renderTask(message.id)}</div>:<div key={message.id} className="aw-assistant" onContextMenu={e=>{e.preventDefault();setSelected(message);}} onTouchStart={()=>{pressTimer.current=setTimeout(()=>setSelected(message),600);}} onTouchMove={()=>{if(pressTimer.current)clearTimeout(pressTimer.current);}} onTouchEnd={()=>{if(pressTimer.current)clearTimeout(pressTimer.current);}}><LellaOrb/><div><strong>Lella</strong>{message.response?.sends.filter(send=>send.type!=='fix').map(send=><div key={send.id}><ChatResult send={send} quote={messages[i-1]?.id!==message.requestId?messages.find(m=>m.id===message.requestId&&!m.hidden)?.content:undefined} onOption={option=>ask(option)} options={optionsMode(message.id)}/>{messages.flatMap(m=>m.response?.sends||[]).filter(fix=>fix.type==='fix'&&fix.corrects===send.id).map(fix=><ChatResult key={fix.id} send={fix} onOption={option=>ask(option)} options={optionsMode(message.id)}/>)}</div>)}</div></div>)}
</div>{panelMode&&<div className="aw-panel-mode-hint"><span id="panel-compose-hint" role="status">Cosa vuoi vedere nella Home?</span><button type="button" className="aw-icon" aria-label="Annulla nuovo pannello" onClick={cancelPanel}><X size={18}/></button></div>}<AttachmentList files={attachments} onRemove={id=>setAttachments(files=>files.filter(file=>file.id!==id))}/>{uploading&&<p role="status" className="aw-input-status">Caricamento del documento…</p>}{inputError&&<p role="alert" className="aw-input-status">{inputError}</p>}<form className="aw-composer" onSubmit={e=>{e.preventDefault();if(input.trim()&&!uploading&&!busy)ask(input.trim());}}><AttachmentPicker project={threadId} disabled={uploading||attachments.length>=3||panelMode} onBusy={setUploading} onError={setInputError} onAdd={file=>setAttachments(items=>[...items,file].slice(-3))}/><textarea rows={1} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(input.trim()&&!uploading&&!busy)ask(input.trim());}}} ref={composer} value={input} onChange={e=>setInput(e.target.value)} placeholder={panelMode?"Descrivi il nuovo pannello…":"Scrivi a Lella…"} aria-describedby={panelMode?"panel-compose-hint":undefined} aria-label="Messaggio a Lella" maxLength={2000}/><VoiceCall active={active} disabled={panelMode||uploading||busy} onTask={async text=>{if(requests.current.size||queue.current.length)return 'Un’attività è già in corso. Attendi il risultato nella chat.';onFirstMessage(text);const id=clientId();append({id,role:'user',content:text});await runTurn(text,id);return messagesRef.current.find(m=>m.requestId===id)?.content||'Nessun risultato verificato. Controlla lo stato e le azioni richieste nella chat.';}}/><VoiceInput disabled={uploading} onError={setInputError} onText={text=>setInput(value=>(value+' '+text).trim().slice(0,2000))}/><button type="submit" aria-label="Invia messaggio" disabled={!input.trim()||uploading||busy}><ArrowUp/></button></form>{feedback&&<p role="status">{feedback}</p>}</section><dialog ref={actions} className="aw-dialog aw-client-dialog" onCancel={()=>setSelected(null)} onClose={()=>setSelected(null)} aria-label="Azioni sul messaggio"><h2>Messaggio</h2><div className="aw-menu"><button onClick={async()=>{try{await copyText(selected?.displayContent||selected?.content||'');setFeedback('Messaggio copiato.');}catch{setFeedback('Copia non riuscita. Seleziona il testo per copiarlo.');}setSelected(null);}}>Copia</button><button onClick={()=>{setInput(`In riferimento a «${selected?.content.slice(0,200)}»: `);setSelected(null);requestAnimationFrame(()=>composer.current?.focus({preventScroll:true}));}}>Rispondi</button><button onClick={()=>{setFeedback('Per segnalare questo messaggio, apri Feedback nel menu del profilo.');setSelected(null);}}>Feedback</button><button onClick={()=>setSelected(null)}>Chiudi</button></div></dialog></>);
}
