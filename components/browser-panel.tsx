"use client";
import {useWorkspaceFetch} from './workspace-context';
import {useSurfaceMotion} from './use-surface-motion';
import {ManagedBrowserPanel} from './managed-browser-panel';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {SecureBrowserForm} from './secure-browser-form';
import {LocalBrowserView,browserCommand,type BrowserConnection} from './local-browser-view';
import {BrowserSessionHeader} from './browser-session-header';
import {Minimize2,MousePointer2,SquarePen,ZoomIn,Scan} from 'lucide-react';
export function BrowserPanel({agentLive,agentBusy,onClose,actionRequired,onResume,paymentRequired,manualRequired}:{agentLive?:string;agentBusy?:boolean;onClose:()=>void;actionRequired?:boolean;paymentRequired?:boolean;manualRequired?:boolean;onResume?:(taskId?:string,controlled?:boolean)=>void}){
 const fetch=useWorkspaceFetch();
 const [site,setSite]=useState('');
 const [connection,setConnection]=useState<BrowserConnection>('connecting'),[zoom,setZoom]=useState(false);
 const available=connection==='ready';
 const [pendingAction,setPendingAction]=useState<'stop'|'take-control'|'resume'|null>(null);
 const [controlRevision,setControlRevision]=useState<number|undefined>(undefined);
 const [cardReady,setCardReady]=useState(false),[remoteBusy,setRemoteBusy]=useState(false);
 const [expanded,setExpanded]=useState(false),[pending,setPending]=useState(false),[manual,setManual]=useState(false),[error,setError]=useState('');const dialog=useRef<HTMLDialogElement>(null);const expandButton=useRef<HTMLButtonElement>(null);
 const previewSlot=useRef<HTMLDivElement>(null),expandedSlot=useRef<HTMLDivElement>(null),previousExpanded=useRef(false);
 const {reveal,cancel}=useSurfaceMotion();
 const [viewHost,setViewHost]=useState<HTMLDivElement|null>(null);
 useEffect(()=>{const host=document.createElement('div');host.className='aw-browser-view-host';setViewHost(host);return()=>host.remove();},[]);
 // Stable portal target: React preserves the frame, input queue and viewer
 // instance when the same computer moves from its card into the dialog.
 useLayoutEffect(()=>{const slot=expanded?expandedSlot.current:previewSlot.current;if(viewHost&&slot)slot.append(viewHost);},[expanded,viewHost,agentLive]);
 useEffect(()=>{const changed=previousExpanded.current!==expanded;previousExpanded.current=expanded;cancel();if(expanded)dialog.current?.showModal();else dialog.current?.close();if(changed)reveal(expanded?dialog.current:previewSlot.current,'browser');},[expanded,reveal,cancel]);
 useEffect(()=>{setExpanded(false);setManual(false);setControlRevision(undefined);setCardReady(false);setRemoteBusy(false);setSite('');setError('');setConnection('connecting');setZoom(false);},[agentLive]);
 useEffect(()=>{
  if(!agentLive||pending)return;
  const pathname=new URL(agentLive).pathname;
  if(pathname.startsWith('/api/managed/view/')||pathname.startsWith('/api/phone-harness/view/'))return;
  let disposed=false;let timer:ReturnType<typeof setTimeout>;
  async function sync(){
   if(!document.hidden)try{
    const state=await browserCommand({action:'session-state',liveUrl:agentLive},fetch);
    if(!disposed){setManual(state.manual===true);setControlRevision(state.controlRevision);setRemoteBusy(state.workerBusy===true);}
   }catch{/* Preview and explicit commands report connection failures. Preserve control state. */}
   if(!disposed)timer=setTimeout(sync,2000);
  }
  void sync();return()=>{disposed=true;clearTimeout(timer);};
 },[agentLive,pending,fetch]);
 if(!agentLive)return null;
 const managedId=new URL(agentLive).pathname.match(/^\/api\/managed\/view\/([a-f0-9]{32})$/)?.[1];
 if(managedId)return <ManagedBrowserPanel id={managedId} onClose={onClose} onResume={onResume}/>;
 const liveUrl=new URL(agentLive);liveUrl.searchParams.set('navbar','false');const phone=liveUrl.pathname.startsWith('/api/phone-harness/view/');const local=phone||liveUrl.pathname.startsWith('/api/browser/local/');
 const view=local?<LocalBrowserView key={agentLive} liveUrl={agentLive} manual={manual} controlRevision={controlRevision} interactive={manual&&expanded&&!pending} compact={!expanded} onSiteChange={setSite} onConnectionChange={setConnection} zoom={zoom} hideSiteBar/>:<iframe tabIndex={manual?0:-1} title="Browser di Lella" src={liveUrl.href} sandbox="allow-same-origin allow-scripts allow-forms allow-popups" style={{pointerEvents:manual?'auto':'none'}}/>;
 async function command(action:'stop'|'take-control'|'resume'){if(action==='resume'&&local&&!available)return;setPendingAction(action);setPending(true);setError('');try{const result=await browserCommand({action,liveUrl:agentLive,...(action==='take-control'?{viewportWidth:window.innerWidth<768?Math.max(360,window.innerWidth-32):1280}:{})},fetch);if(action==='stop'){setExpanded(false);onClose();}else if(action==='take-control'){setManual(true);setControlRevision(result.controlRevision);setCardReady(false);setExpanded(true);}else{setManual(false);setExpanded(false);setCardReady(!!result.paymentRequired);if(!result.paymentRequired&&!phone)onResume?.(result.taskId);}}catch(e){setError(e instanceof Error?e.message:'Operazione non riuscita. Riprova.');}finally{setPending(false);setPendingAction(null);}}
 const resume=<button type="button" className="aw-result-action aw-browser-continue" disabled={pending||agentBusy||remoteBusy||(local&&!available)} aria-busy={pendingAction==='resume'} onClick={()=>command('resume')}>{pendingAction==='resume'?'Riprendo…':phone?'Termina controllo manuale':'Ho finito, continua'}</button>;
 const connectionStatus=connection==='connecting'?'Connessione al browser…':'Connessione non disponibile';
 const status=pendingAction==='take-control'?'Apertura del controllo manuale…':local&&!available?connectionStatus:manual?'Controllo manuale':actionRequired?'Azione richiesta':(agentBusy||remoteBusy)?'Lella sta navigando':'Navigazione in pausa';
 const takeover=<button type="button" className="aw-result-action lc-takeover" disabled={agentBusy||remoteBusy||pending} onClick={()=>command('take-control')}><MousePointer2 size={16} aria-hidden="true"/>{pendingAction==='take-control'?'Apertura…':'Intervieni nel browser'}</button>;
 return <><section className="aw-auto-browser lc-browser-session" aria-label="Browser connesso">
  <BrowserSessionHeader site={site||undefined} status={status}>
   <button type="button" className="aw-icon" aria-label={manual?'Apri controllo manuale':'Intervieni nel browser'} title={manual?'Apri controllo manuale':'Intervieni nel browser'} disabled={agentBusy||remoteBusy||pending} onClick={()=>manual?setExpanded(true):command('take-control')}><SquarePen size={18}/></button>
  </BrowserSessionHeader>
  <div className="aw-browser-square" aria-label="Anteprima del browser, espandi per leggere"><div ref={previewSlot} className="aw-browser-view-slot"/><button ref={expandButton} type="button" className="lr-preview-open" aria-label="Espandi browser" title="Espandi browser" onClick={()=>setExpanded(true)}/></div>
  {manual&&<div className="aw-browser-handoff lc-browser-footer"><p>Lella è in pausa. Completa il passaggio nel browser.</p>{resume}</div>}
  {error&&<p role="alert">{error}</p>}
  <dialog ref={dialog} className="aw-browser-modal lc-browser-expanded" aria-label="Browser espanso" onCancel={()=>setExpanded(false)} onClose={()=>{if(dialog.current?.open)return;setExpanded(false);const active=document.activeElement;if(active===document.body||dialog.current?.contains(active))expandButton.current?.focus();}}>
   <BrowserSessionHeader site={site||undefined} status={pendingAction==='resume'?'Lella sta riprendendo…':local&&!available?connectionStatus:manual?'Controllo manuale · Lella è in pausa':'Browser di Lella'}>
    {local&&<button type="button" className="aw-icon" aria-label={zoom?'Adatta pagina':'Ingrandisci pagina'} title={zoom?'Adatta pagina':'Ingrandisci pagina'} aria-pressed={zoom} onClick={()=>setZoom(v=>!v)}>{zoom?<Scan size={18}/>:<ZoomIn size={18}/>}</button>}
    <button type="button" autoFocus className="aw-icon" aria-label="Riduci browser" title="Riduci browser" onClick={()=>setExpanded(false)}><Minimize2 size={16}/></button>
   </BrowserSessionHeader>
   <div ref={expandedSlot} className="aw-browser-view-slot"/>
   <div className="lc-browser-footer"><button type="button" className="aw-result-action lc-browser-end" aria-label="Termina sessione browser" disabled={agentBusy||remoteBusy||pending} onClick={()=>command('stop')}>{pendingAction==='stop'?'Chiusura…':'Termina sessione'}</button>{manual?resume:takeover}</div>
   {error&&<p role="alert">{error}</p>}
  </dialog>
 </section>{viewHost&&createPortal(view,viewHost)}{!phone&&(cardReady||actionRequired||manual)&&!expanded&&!agentBusy&&<SecureBrowserForm onManual={()=>command('take-control')} payment={cardReady||paymentRequired} liveUrl={agentLive} busy={agentBusy} onSubmitted={taskId=>{setCardReady(false);setManual(false);onResume?.(taskId);}}/>}</>;
}
