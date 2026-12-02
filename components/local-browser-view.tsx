"use client";
import {useWorkspaceFetch} from './workspace-context';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
export async function browserCommand(body:Record<string,unknown>,fetch:typeof globalThis.fetch=globalThis.fetch,signal?:AbortSignal){let response:Response;try{response=await fetch('/api/browser',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});}catch{throw Error('Connessione a Lella interrotta. Il browser non è raggiungibile; riprova quando il server è disponibile.');}const result=await response.json();if(!response.ok)throw Error(result.error||'Browser non disponibile.');return result;}
export type BrowserConnection='connecting'|'ready'|'unavailable';
export function LocalBrowserView({liveUrl,manual,controlRevision,interactive=manual,compact=false,onSiteChange,onConnectionChange,zoom:externalZoom,hideSiteBar=false}:{liveUrl:string;manual:boolean;controlRevision?:number;interactive?:boolean;compact?:boolean;onSiteChange?:(site:string)=>void;onConnectionChange?:(state:BrowserConnection)=>void;zoom?:boolean;hideSiteBar?:boolean}){
 const fetch=useWorkspaceFetch();
 const command=(body:Record<string,unknown>)=>browserCommand(body,fetch);
 const [frame,setFrame]=useState<{image:string;width:number;height:number;site:string;documentAvailable?:boolean;controlRevision?:number;manual?:boolean}|null>(null),[error,setError]=useState(''),[frameError,setFrameError]=useState(''),[ownZoom,setZoom]=useState(false);
 const [retrying,setRetrying]=useState(false);
 const zoom=externalZoom??ownZoom;
 interactive=interactive&&!!frame&&!frameError;
 useEffect(()=>{onConnectionChange?.(frameError?'unavailable':!frame||(manual&&(frame.manual!==true||(controlRevision!==undefined&&frame.controlRevision!==controlRevision)))?'connecting':'ready');},[frameError,!!frame,frame?.manual,frame?.controlRevision,manual,controlRevision,onConnectionChange]);
 const [downloading,setDownloading]=useState(false);
 async function downloadDocument(){
  setDownloading(true);setError('');
  try{const {file}=await command({action:'download-document',liveUrl});const response=await fetch('/api/attachments?id='+encodeURIComponent(file.id));if(!response.ok)throw Error('Download non riuscito. Riprova.');const blob=await response.blob();const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=file.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
  catch(e){setError(e instanceof Error?e.message:'Documento non recuperato.');}
  finally{setDownloading(false);}
 }
 const canvas=useRef<HTMLDivElement>(null),queue=useRef<Promise<unknown>>(Promise.resolve());
 const refreshFrame=useRef<()=>void>(()=>{});
 const control=useRef({epoch:0,interactive,manual,frame,controlRevision});
 useLayoutEffect(()=>{control.current.epoch++;control.current.interactive=interactive;return()=>{control.current.epoch++;control.current.interactive=false;};},[interactive,liveUrl]);
 useLayoutEffect(()=>{control.current.manual=manual;control.current.frame=frame;control.current.controlRevision=controlRevision;},[manual,frame,controlRevision]);
 useEffect(()=>{refreshFrame.current();},[manual]);
 useEffect(()=>{if(frame?.site)onSiteChange?.(frame.site);},[frame?.site,onSiteChange]);
 // Keep only the latest unsent scroll burst. A slow connection must not
 // replay seconds of stale wheel events before showing the next frame.
 const scroll=useRef<(x:number,y:number,dx:number,dy:number)=>void>(()=>{});
 const gesture=useRef<{id:number;x:number;y:number;lastX:number;lastY:number;touch:boolean;moved:boolean}|null>(null);
 useEffect(()=>{
  const el=canvas.current;if(!interactive||!el)return;
  let delta=0,dx=0,busy=false,disposed=false,timer:ReturnType<typeof setTimeout>|undefined;
  let point={x:0,y:0};
  const flush=async()=>{
   timer=undefined;if(disposed||busy||(!delta&&!dx))return;
   busy=true;const values={kind:'scroll',delta,deltaX:dx,...point};delta=0;dx=0;
   await input(values);busy=false;
   if(!disposed&&(delta||dx))timer=setTimeout(()=>void flush(),32);
  };
  scroll.current=(x,y,xDelta,yDelta)=>{
   point={x,y};delta=Math.max(-800,Math.min(800,delta+yDelta));dx=Math.max(-800,Math.min(800,dx+xDelta));
   if(!busy&&!timer)timer=setTimeout(()=>void flush(),24);
  };
  const wheel=(e:WheelEvent)=>{
   const img=el.querySelector('img');if(!img)return;
   const r=browserImageRect(img);
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
   const unit=e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1;
   e.preventDefault();
   const remaining=panCanvas(el,e.deltaX*unit,e.deltaY*unit);
   if(!remaining.dx&&!remaining.dy)return;
   const p=browserPoint(img,e.clientX,e.clientY);
   scroll.current(p.x,p.y,remaining.dx,remaining.dy);
  };
  el.addEventListener('wheel',wheel,{passive:false});
  return()=>{disposed=true;scroll.current=()=>{};el.removeEventListener('wheel',wheel);clearTimeout(timer);gesture.current=null;};
 },[liveUrl,interactive]);
 useEffect(()=>{
  let disposed=false,inFlight=false,refreshAgain=false,failures=0;
  let timer:ReturnType<typeof setTimeout>|undefined;
  const abort=new AbortController();
  const schedule=(delay:number,force=false)=>{clearTimeout(timer);if(!disposed)timer=setTimeout(()=>void refresh(force),delay);};
  async function refresh(force=false){
   clearTimeout(timer);
   if(disposed)return;
   if(inFlight){refreshAgain=true;return;}
   if(document.hidden&&!force){schedule(1000);return;}
   // One frame in flight: keep feedback alive even during continuous input.
   inFlight=true;
   try{const next=await browserCommand({action:'frame',liveUrl},fetch,abort.signal);if(!disposed){failures=0;setFrame(next);setFrameError('');}}
   catch(e){failures++;if(!disposed)setFrameError(e instanceof Error?e.message:'Anteprima non disponibile.');}
   finally{inFlight=false;if(!disposed){setRetrying(false);schedule(failures?Math.min(5000,1000*failures):refreshAgain?0:control.current.manual?120:2000,refreshAgain);refreshAgain=false;}}
  }
  // Explicit takeover/input still needs one frame if Safari's visibility state
  // lags behind the interaction. Only passive background polling is suspended.
  refreshFrame.current=()=>void refresh(true);
  const visible=()=>{if(!document.hidden)void refresh();};document.addEventListener('visibilitychange',visible);
  void refresh(true);
  return()=>{disposed=true;abort.abort();clearTimeout(timer);refreshFrame.current=()=>{};document.removeEventListener('visibilitychange',visible);};
 },[liveUrl,fetch]);
 async function input(values:Record<string,unknown>){
  if(!control.current.interactive)return;setError('');
  const epoch=control.current.epoch,revision=control.current.frame?.controlRevision;
  const work=queue.current.catch(()=>{}).then(async()=>{
   try{
    if(epoch!==control.current.epoch||!control.current.interactive)return;
    if(control.current.frame?.manual!==true||(control.current.controlRevision!==undefined&&revision!==control.current.controlRevision)){refreshFrame.current();return;}
    await command({action:'input',liveUrl,...values,controlRevision:revision});
   }
   catch(e){if(epoch===control.current.epoch)setError(e instanceof Error?e.message:'Comando non riuscito.');}
   finally{if('text' in values)values.text='';refreshFrame.current();}
  });queue.current=work;await work;
 }

 return <div className={`aw-local-browser${new URL(liveUrl).pathname.startsWith('/api/phone-harness/view/')?' aw-phone-browser':''}`}>{!compact&&!hideSiteBar&&<div className="aw-browser-site">{frame?.site||'Connessione al browser…'}{manual&&<button type="button" className="aw-result-action" onClick={()=>setZoom(!zoom)}>{zoom?'Adatta pagina':'Ingrandisci pagina'}</button>}</div>}<div ref={canvas} data-control-ready={interactive&&frame?.manual===true&&(controlRevision===undefined||controlRevision===frame.controlRevision)} data-stale={!!frameError} className="aw-browser-canvas" tabIndex={interactive?0:-1} role="group" aria-label="Pagina del browser. Usa Tab e Invio o tocca la pagina. Premi Maiusc+Esc per tornare ai controlli di Lella." onPaste={e=>{if(interactive){e.preventDefault();const text=e.clipboardData.getData('text');if(text)void input({kind:'text',text:text.slice(0,1024)});}}} onKeyDown={e=>{if(interactive&&e.shiftKey&&e.key==='Escape'){e.preventDefault();const exit=e.currentTarget.closest('dialog')?.querySelector<HTMLButtonElement>('[aria-label="Riduci browser"]');if(exit)exit.focus();else e.currentTarget.blur();return;}if(interactive&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();void input({kind:'text',text:e.key});return;}if(interactive&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'){e.preventDefault();void input({kind:'key',key:'ControlOrMeta+A'});return;}if(interactive&&['Tab','Escape','Enter','Backspace','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Delete','Home','End','PageUp','PageDown',' '].includes(e.key)){e.preventDefault();void input({kind:'key',key:e.key==='Tab'&&e.shiftKey?'Shift+Tab':e.key===' '?'Space':e.key});}}}>{frame?<img draggable={false} className={zoom?'aw-page-zoom':!compact?'aw-page-fit':''} src={frame.image} alt={frameError?"Ultima anteprima disponibile del browser":"Pagina corrente del browser"} width={frame.width} height={frame.height} style={{touchAction:interactive?'none':undefined,...(!compact&&!zoom?{width:'100%',height:'100%',objectFit:'contain' as const,objectPosition:'center'}:{})}}
 onPointerDown={e=>{
  if(!interactive||e.button!==0)return;
  const bounds=browserImageRect(e.currentTarget);
  if(e.clientX<bounds.left||e.clientX>bounds.right||e.clientY<bounds.top||e.clientY>bounds.bottom)return;
  canvas.current?.focus({preventScroll:true});const p=browserPoint(e.currentTarget,e.clientX,e.clientY);
  gesture.current={id:e.pointerId,x:p.x,y:p.y,lastX:e.clientX,lastY:e.clientY,touch:e.pointerType==='touch',moved:false};
  e.currentTarget.setPointerCapture(e.pointerId);
 }}
 onPointerMove={e=>{
  if(!interactive)return;
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;
  const p=browserPoint(e.currentTarget,e.clientX,e.clientY);
  if(Math.hypot(p.x-g.x,p.y-g.y)>5)g.moved=true;
  if(g.touch&&g.moved){
   const el=canvas.current;const bounds=browserImageRect(e.currentTarget);
   const scale=bounds.width/Number(e.currentTarget.getAttribute('width'));
   const rest=el?panCanvas(el,g.lastX-e.clientX,g.lastY-e.clientY):{dx:0,dy:0};
   if(rest.dx||rest.dy)scroll.current(g.x,g.y,rest.dx/scale,rest.dy/scale);
  }
  g.lastX=e.clientX;g.lastY=e.clientY;
 }}
 onPointerUp={e=>{
  if(!interactive)return;
  const g=gesture.current;if(!g||g.id!==e.pointerId)return;gesture.current=null;
  e.currentTarget.releasePointerCapture(e.pointerId);
  const p=browserPoint(e.currentTarget,e.clientX,e.clientY);
  if(!g.moved)void input({kind:'click',x:p.x,y:p.y});
  else if(!g.touch)void input({kind:'drag',x:g.x,y:g.y,toX:p.x,toY:p.y});
 }}
 onPointerCancel={()=>{gesture.current=null;}}
 />:<p role="status">Caricamento della pagina…</p>}</div>{!compact&&!frameError&&frame?.documentAvailable&&<button type="button" className="aw-result-action" disabled={downloading} aria-busy={downloading} onClick={()=>void downloadDocument()}>{downloading?'Recupero PDF…':'Scarica il PDF'}</button>}{frameError?<div className="lc-browser-connection" role="alert"><div><strong>Browser non disponibile</strong><p>{frameError}</p>{frame&&<small>L’immagine mostra l’ultima anteprima disponibile.</small>}</div><button type="button" className="aw-result-action" disabled={retrying} aria-busy={retrying} onClick={()=>{setRetrying(true);refreshFrame.current();}}>{retrying?'Riconnessione…':'Riprova connessione'}</button></div>:error&&<p className="lc-browser-input-error" role="alert">{error}</p>}</div>;
}

function browserPoint(img:HTMLImageElement,clientX:number,clientY:number){
 // Screenshot pixels may differ from CSS viewport pixels (Retina/CDP scaling).
 // Use the dimensions supplied with the frame, never the decoded image density.
 const r=browserImageRect(img);
 const width=Number(img.getAttribute('width')),height=Number(img.getAttribute('height'));
 return {x:Math.max(0,Math.min(width-1,(clientX-r.left)*width/r.width)),y:Math.max(0,Math.min(height-1,(clientY-r.top)*height/r.height))};
}

// object-fit letterboxing must not change the coordinates sent to the computer.
function browserImageRect(img:HTMLImageElement){
 const r=img.getBoundingClientRect();
 if(!img.classList.contains('aw-page-fit'))return r;
 const scale=Math.min(r.width/Number(img.getAttribute('width')),r.height/Number(img.getAttribute('height')));
 const width=Number(img.getAttribute('width'))*scale,height=Number(img.getAttribute('height'))*scale;
 const left=r.left+(r.width-width)/2,top=r.top+(r.height-height)/2;
 return {left,top,right:left+width,bottom:top+height,width,height};
}
// Consume local overflow first. Sending every gesture remotely makes a zoomed
// screenshot's lower part unreachable when the remote page is already at its end.
function panCanvas(el:HTMLDivElement,dx:number,dy:number){
 const x=el.scrollLeft,y=el.scrollTop;
 el.scrollLeft=Math.max(0,Math.min(el.scrollWidth-el.clientWidth,x+dx));
 el.scrollTop=Math.max(0,Math.min(el.scrollHeight-el.clientHeight,y+dy));
 return {dx:dx-(el.scrollLeft-x),dy:dy-(el.scrollTop-y)};
}
