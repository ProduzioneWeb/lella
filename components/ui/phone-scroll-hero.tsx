"use client";

import * as React from "react";
import {LazyMotion,domAnimation,m,useMotionValue,useTransform} from "framer-motion";
import {cn} from "@/lib/utils";

export interface PhoneScrollHeroProps {
  titleComponent:React.ReactNode;
  children?:React.ReactNode;
  overlap?:number;
  tilt?:number;
  className?:string;
  labelledBy?:string;
}
const useIsomorphicLayoutEffect=typeof window!=="undefined"?React.useLayoutEffect:React.useEffect;

function PhoneFrame({children}:{children?:React.ReactNode}) {
 return <div className="scroll-phone-frame">
  <span className="phone-side phone-side-short" aria-hidden="true"/>
  <span className="phone-side phone-side-volume" aria-hidden="true"/>
  <span className="phone-side phone-side-power" aria-hidden="true"/>
  <div className="phone-chassis"><div className="phone-screen"><div className="phone-camera" aria-hidden="true"/>{children}</div></div>
 </div>;
}

/** Adapted from the user-supplied 21st.dev PhoneScrollHero. */
export function PhoneScrollHero({titleComponent,children,overlap=20,tilt=22,className,labelledBy}:PhoneScrollHeroProps) {
 const [reduced,setReduced]=React.useState(true);
 const [focused,setFocused]=React.useState(false);
 const [frozen,setFrozen]=React.useState({phone:"none",title:"none"});
 const still=reduced!==false || focused;
 const sectionRef=React.useRef<HTMLElement>(null);
 const progress=useMotionValue(0);
 useIsomorphicLayoutEffect(()=>{
  const win=sectionRef.current?.ownerDocument.defaultView;
  if(!win) return;
  const media=win.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>setReduced(media.matches);
  sync();
  media.addEventListener("change",sync);
  return ()=>media.removeEventListener("change",sync);
 },[]);
 useIsomorphicLayoutEffect(()=>{
  if(still) return;
  const el=sectionRef.current;
  if(!el) return;
  const win=el.ownerDocument.defaultView;
  if(!win) return;
  let raf=0;
  const update=()=>{
   raf=0;
   const rect=el.getBoundingClientRect();
   const travel=Math.max(1,rect.height-win.innerHeight);
   progress.set(Math.min(1,Math.max(0,-rect.top/travel)));
  };
  const schedule=()=>{if(!raf) raf=win.requestAnimationFrame(update);};
  update();
  win.addEventListener("scroll",schedule,{passive:true});
  win.addEventListener("resize",schedule);
  return ()=>{win.removeEventListener("scroll",schedule);win.removeEventListener("resize",schedule);if(raf)win.cancelAnimationFrame(raf);};
 },[still,progress]);
 const phoneTransform=useTransform(progress,p=>`translateY(${-overlap*p}%) rotateX(${tilt*(1-p)}deg) scale(${.94+.06*p})`);
 const titleTransform=useTransform(progress,p=>`translateY(${-24*p}px)`);
 return <LazyMotion features={domAnimation}><section ref={sectionRef} aria-labelledby={labelledBy} aria-label={labelledBy?undefined:"Anteprima Lella sul telefono"} className={cn("phone-scroll-hero",className)} data-still={still}
 onFocusCapture={()=>{setFrozen({phone:phoneTransform.get(),title:titleTransform.get()});setFocused(true);}} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}>
  <div className="phone-scroll-perspective">
   <m.div className="phone-scroll-title" style={{transform:reduced?"none":focused?frozen.title:titleTransform}}>{titleComponent}</m.div>
   <m.div className="phone-scroll-device" style={{transform:reduced?"none":focused?frozen.phone:phoneTransform}}><PhoneFrame>{children}</PhoneFrame></m.div>
  </div>
 </section></LazyMotion>;
}
export default PhoneScrollHero;
