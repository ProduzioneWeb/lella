'use client';
import {useEffect,useRef,type ReactNode} from 'react';
import {MoreHorizontal} from 'lucide-react';

/** Native disclosure with predictable pointer dismissal and keyboard return. */
export function PanelOptions({label,children}:{label:string;children:ReactNode}){
 const menu=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  const outside=(event:PointerEvent)=>{const node=menu.current;if(node?.open&&!node.contains(event.target as Node))node.open=false;};
  document.addEventListener('pointerdown',outside);
  return()=>document.removeEventListener('pointerdown',outside);
 },[]);
 return <details ref={menu} className="hp-options" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))event.currentTarget.open=false;}} onKeyDown={event=>{
  if(event.key==='Escape'&&event.currentTarget.open){event.preventDefault();event.stopPropagation();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}
 }} onClick={event=>{if((event.target as HTMLElement).closest('button')){const node=event.currentTarget;const restore=node.contains(document.activeElement);node.open=false;if(restore)node.querySelector('summary')?.focus();}}}>
  <summary aria-label={label}><MoreHorizontal size={18} aria-hidden="true"/></summary>
  <div>{children}</div>
 </details>;
}
