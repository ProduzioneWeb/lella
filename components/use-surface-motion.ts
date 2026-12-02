'use client';
import {useCallback,useEffect,useRef} from 'react';

// One input-modality subscription, shared by every mounted surface.
let users=0,keyboard=true,detach:(()=>void)|undefined;
const running=new Set<Animation>();
function stopAll(){for(const animation of running)animation.cancel();running.clear();}
function subscribe(){
 if(users++===0){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const onKey=()=>{keyboard=true;document.documentElement.dataset.lellaInput='keyboard';stopAll();};
  const onPointer=()=>{keyboard=false;document.documentElement.dataset.lellaInput='pointer';stopAll();};
  const onMove=(event:PointerEvent)=>{if(keyboard&&event.pointerType!=='touch'){keyboard=false;document.documentElement.dataset.lellaInput='pointer';}};
  const onVisibility=()=>{if(document.hidden)stopAll();};
  const onPreference=()=>{if(reduced.matches)stopAll();};
  document.addEventListener('keydown',onKey,true);document.addEventListener('pointerdown',onPointer,true);
  document.addEventListener('pointermove',onMove,{passive:true});
  document.addEventListener('wheel',stopAll,{passive:true,capture:true});document.addEventListener('touchstart',stopAll,{passive:true,capture:true});
  document.addEventListener('visibilitychange',onVisibility);reduced.addEventListener('change',onPreference);
  detach=()=>{document.removeEventListener('keydown',onKey,true);document.removeEventListener('pointerdown',onPointer,true);document.removeEventListener('pointermove',onMove);document.removeEventListener('wheel',stopAll,true);document.removeEventListener('touchstart',stopAll,true);document.removeEventListener('visibilitychange',onVisibility);reduced.removeEventListener('change',onPreference);delete document.documentElement.dataset.lellaInput;stopAll();keyboard=true;};
 }
 return()=>{if(--users===0){detach?.();detach=undefined;}};
}
export function useSurfaceMotion(){
 const owned=useRef<Animation|null>(null);
 const cancel=useCallback(()=>{if(owned.current){running.delete(owned.current);owned.current.cancel();owned.current=null;}},[]);
 useEffect(()=>{const unsubscribe=subscribe();return()=>{cancel();unsubscribe();};},[cancel]);
 const reveal=useCallback((node:HTMLElement|null,kind:'sidebar'|'browser'|'documents')=>{
  cancel();
  if(!node||keyboard||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||!node.getClientRects().length||!node.animate)return;
  const style=getComputedStyle(node),duration=parseFloat(style.getPropertyValue(kind==='sidebar'?'--lc-reveal-speed':'--lc-speed')),easing=style.getPropertyValue('--lc-ease').trim(),opacity=style.getPropertyValue('--lc-reveal-opacity').trim();
  if(!duration||!easing||!opacity)return;
  const frames:Keyframe[]=kind==='sidebar'?[{opacity,transform:`translateX(-${style.getPropertyValue('--lc-motion-distance').trim()})`},{opacity:1,transform:'none'}]:[{opacity},{opacity:1}];
  const animation=node.animate(frames,{duration,easing});owned.current=animation;running.add(animation);
  const release=()=>{running.delete(animation);if(owned.current===animation)owned.current=null;};
  animation.onfinish=release;animation.oncancel=release;
 },[cancel]);
 return {reveal,cancel};
}
