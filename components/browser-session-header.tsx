"use client";
import {useEffect,useLayoutEffect,useRef,type ReactNode} from 'react';
import {Globe2} from 'lucide-react';

/** Shared visual chrome; execution and control state stay in the owning panel. */
export function BrowserSessionHeader({site,status,children}:{site?:string;status:string;children:ReactNode}){
 const label=useRef<HTMLSpanElement>(null),previous=useRef(status),animation=useRef<Animation|null>(null),keyboard=useRef(false);
 useEffect(()=>{
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const stop=()=>{animation.current?.cancel();animation.current=null;};
  const onKey=()=>{keyboard.current=true;stop();};
  const onPointer=()=>{keyboard.current=false;};
  const onPreference=()=>{if(reduce.matches)stop();};
  document.addEventListener('keydown',onKey,true);document.addEventListener('pointerdown',onPointer,true);reduce.addEventListener('change',onPreference);
  return()=>{stop();document.removeEventListener('keydown',onKey,true);document.removeEventListener('pointerdown',onPointer,true);reduce.removeEventListener('change',onPreference);};
 },[]);
 useLayoutEffect(()=>{
  if(previous.current===status)return;previous.current=status;
  const node=label.current;
  if(!node||keyboard.current||document.hidden||!node.getClientRects().length||window.matchMedia('(prefers-reduced-motion: reduce)').matches){animation.current?.cancel();animation.current=null;return;}
  const style=getComputedStyle(node);
  const opacity=animation.current?.playState==='running'?style.opacity:style.getPropertyValue('--lc-status-enter-opacity').trim();
  animation.current?.cancel();
  const duration=parseFloat(style.getPropertyValue('--lc-speed'));
  const easing=style.getPropertyValue('--lc-ease').trim();
  if(!duration||!easing||!opacity||!node.animate)return;
  animation.current=node.animate([{opacity},{opacity:1}],{duration,easing});
 },[status]);
 return <header className="lc-browser-toolbar">
  <span className="lr-browser-lights" aria-hidden="true"><i/><i/><i/></span><Globe2 className="lc-browser-globe" size={16} aria-hidden="true"/>
  <div className="lc-browser-identity">
   {site&&<span className="lc-browser-destination" title={site}>{site}</span>}
   <strong className="lc-browser-status" role="status" aria-live="polite"><span ref={label} className="lc-browser-status-label">{status}</span></strong>
  </div>
  <div className="lc-browser-tools">{children}</div>
 </header>;
}
