'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {ArrowUpRight,ChevronLeft,ChevronRight,Download,FileText,Globe} from 'lucide-react';
import {useSurfaceMotion} from './use-surface-motion';
import {useWorkspaceUrl,useWorkspaceFetch} from './workspace-context';
import type {FileDetails,Link} from '../lib/agent/responses';

function host(value:string){try{return new URL(value).hostname.replace(/^www\./,'');}catch{return '';}}
function PdfCover({url,name}:{url:string;name:string}){
 const frame=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [state,setState]=useState<'loading'|'ready'|'failed'>('loading');
 useEffect(()=>{
  let cancelled=false,dispose:(()=>void)|undefined;setState('loading');
  async function render(){try{
   // Only local protected attachments; never send a private PDF to another service.
   const source=new URL(url,location.origin);if(source.origin!==location.origin||source.pathname!=='/api/attachments')throw Error('Unsupported preview');
   const {renderPdfCover}=await import('../lib/pdf-preview');if(cancelled||!canvas.current)return;
   const work=renderPdfCover(canvas.current,source.href);dispose=work.destroy;
   await work.ready;if(!cancelled)setState('ready');
  }catch{if(!cancelled)setState('failed');}}
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();void render();}},{rootMargin:'160px'});
  if(frame.current)observer.observe(frame.current);
  return()=>{cancelled=true;observer.disconnect();dispose?.();};
 },[url]);
 return <div ref={frame} className="lr-preview-cover lr-preview-pdf" aria-busy={state==='loading'}>
  <canvas ref={canvas} hidden={state!=='ready'} role="img" aria-label={`Prima pagina di ${name}`}/>
  {state!=='ready'&&<span className="lr-preview-placeholder"><FileText size={32} aria-hidden="true"/><span>{state==='loading'?'Anteprima PDF…':'Anteprima non disponibile'}</span></span>}
 </div>;
}
function LinkCover({image,source,href}:{image?:string;source:string;href:string}){
 const fetch=useWorkspaceFetch(),[preview,setPreview]=useState(image),[failed,setFailed]=useState(false),frame=useRef<HTMLDivElement>(null);
 useEffect(()=>{setPreview(image);setFailed(false);if(image)return;const abort=new AbortController();const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();void fetch('/api/link-preview?url='+encodeURIComponent(href),{signal:abort.signal}).then(r=>r.ok?r.json():{}).then((data:{image?:unknown})=>{if(!abort.signal.aborted&&typeof data.image==='string')setPreview(data.image);}).catch(()=>{});}},{rootMargin:'160px'});if(frame.current)observer.observe(frame.current);return()=>{abort.abort();observer.disconnect();};},[href,image,fetch]);
 return <div ref={frame} className="lr-preview-cover">{preview&&!failed?<img src={preview} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<span className="lr-preview-placeholder"><Globe size={32} aria-hidden="true"/><span>{source}</span></span>}</div>;
}
export function ResultPreviewStack({items,files=false}:{items:(Link & {file?:FileDetails})[];files?:boolean}){
 const scoped=useWorkspaceUrl(),stackId=useId(),rail=useRef<HTMLDivElement>(null);
 const collection=useRef<HTMLDivElement>(null);const {reveal}=useSurfaceMotion();
 useEffect(()=>{reveal(collection.current,'documents');},[reveal]);
 const [active,setActive]=useState(0),[overflow,setOverflow]=useState(false);
 const itemKeys=items.map(item=>item.url).join('\n');
 useEffect(()=>{
  const node=rail.current;if(!node)return;
  let frame=0;
  const measure=()=>{
   frame=0;
   if(!window.matchMedia('(max-width:640px)').matches){setActive(0);setOverflow(false);return;}
   const maxScroll=Math.max(0,node.scrollWidth-node.clientWidth);setOverflow(maxScroll>1);
   const start=node.getBoundingClientRect().left+parseFloat(getComputedStyle(node).paddingLeft);
   const cards=Array.from(node.children) as HTMLElement[];
   let nearest=0,distance=Infinity;
   cards.forEach((card,index)=>{const target=Math.min(maxScroll,Math.max(0,node.scrollLeft+card.getBoundingClientRect().left-start));const delta=Math.abs(node.scrollLeft-target);if(delta<distance){nearest=index;distance=delta;}});
   setActive(nearest);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(measure);};
  const resize=new ResizeObserver(schedule);resize.observe(node);
  node.addEventListener('scroll',schedule,{passive:true});node.addEventListener('focusin',schedule);
  measure();return()=>{resize.disconnect();node.removeEventListener('scroll',schedule);node.removeEventListener('focusin',schedule);cancelAnimationFrame(frame);};
 },[itemKeys]);
 const current=Math.min(active,Math.max(0,items.length-1));
 function goTo(index:number){
  const node=rail.current;if(!node||index<0||index>=items.length)return;
  const card=node.children[index] as HTMLElement;
  const left=node.scrollLeft+card.getBoundingClientRect().left-node.getBoundingClientRect().left-parseFloat(getComputedStyle(node).paddingLeft);
  node.scrollTo({left,behavior:'instant'});setActive(index);
 }
 if(!items.length)return null;
 return <div ref={collection} className="lr-preview-collection" data-paged={overflow}>
  <div className="lr-collection-header">
   <span>{files?'Documenti':'Link'}</span><span className="lr-collection-total">{items.length}</span>
   {items.length>1&&<div className="lr-collection-navigation" role="group" aria-label={files?'Naviga i documenti':'Naviga i link'}>
    <span className="lr-collection-position" role="status" aria-live="polite" aria-atomic="true">{current+1} di {items.length}</span>
    <button type="button" aria-label={files?'Documento precedente':'Link precedente'} aria-controls={`${stackId}-rail`} disabled={current===0} onClick={()=>goTo(current-1)}><ChevronLeft size={16} aria-hidden="true"/></button>
    <button type="button" aria-label={files?'Documento successivo':'Link successivo'} aria-controls={`${stackId}-rail`} disabled={current===items.length-1} onClick={()=>goTo(current+1)}><ChevronRight size={16} aria-hidden="true"/></button>
   </div>}
  </div>
  <div ref={rail} id={`${stackId}-rail`} onKeyDown={event=>{
   if(event.target!==event.currentTarget||!window.matchMedia('(max-width:640px)').matches)return;
   const next=event.key==='ArrowRight'?current+1:event.key==='ArrowLeft'?current-1:event.key==='Home'?0:event.key==='End'?items.length-1:undefined;
   if(next!==undefined){event.preventDefault();goTo(next);}
  }} className={`lr-preview-stack ${items.length===2?'lr-preview-pair':''}`} role="list" aria-label={files?'Documenti':'Link'} tabIndex={items.length>1?0:undefined}>
  {items.map((item,index)=>{
   const file=item.file,name=file?.name||item.label,source=host(file?.source||item.url),pdf=file?.mime==='application/pdf';
   const target=scoped(pdf?item.url+'&inline=1':item.url);
   return <article className="lr-preview-card" role="listitem" key={item.url+'-'+index}>
    <a className="lr-resource-open" href={target} target="_blank" rel="noopener noreferrer" aria-describedby={`${stackId}-${index}`} aria-label={pdf?`Apri PDF: ${name}`:`Apri ${name}`}>
     {pdf?<PdfCover url={scoped(item.url)} name={name}/>:files?<div className="lr-preview-cover"><span className="lr-preview-placeholder"><FileText size={32} aria-hidden="true"/><span>{file?.mime||'Documento'}</span></span></div>:<LinkCover image={item.preview} source={source} href={item.url}/>}
     <div className="lr-preview-caption"><strong>{name}</strong><span id={`${stackId}-${index}`} className="lr-preview-metadata"><span>{source}</span>{file&&<span className="lr-file-meta">{pdf?'PDF':file.mime} · {new Intl.NumberFormat('it-IT',{maximumFractionDigits:1}).format(file.size/1024)} KB</span>}</span>{!files&&<ArrowUpRight size={16} aria-hidden="true"/>}</div>
    </a>
    {files&&<div className="lr-preview-actions"><a className="lr-document-primary" href={target} target="_blank" rel="noopener noreferrer" aria-describedby={`${stackId}-${index}`} aria-label={`Apri ${name}`}>{pdf?'Apri PDF':'Apri'}<ArrowUpRight size={16} aria-hidden="true"/></a><a href={scoped(item.url)} download={file?.name||true} aria-label={`Scarica ${name}`}><Download size={16} aria-hidden="true"/>Scarica</a></div>}
   </article>;
  })}
 </div></div>;
}
