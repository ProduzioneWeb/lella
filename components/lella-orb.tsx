"use client";
import {useEffect,useState} from "react";

/**
 * Lella's assistant mark: a violet orb with the brand arch inside.
 * The glow, orbiting highlight and breathing are adapted from "Generating Orb" by adrielzimbril (@spaceui) on 21st.dev
 * (https://21st.dev/@adrielzimbril/components/generating-orb), recoloured to Lella's violet. Pure CSS, no dependency;
 * motion is transform/opacity only and stops under prefers-reduced-motion.
 */
export function LellaOrb({animated=false,className=''}:{animated?:boolean;className?:string}){
 return <span className={`portal-mark lella-orb${animated?' is-thinking':''} ${className}`} aria-hidden="true"><span className="lella-orb-glow"/><span className="lella-orb-body"/><span className="lella-orb-arch"/></span>;
}

/** Seconds since `since`, ticking once per second; starts empty so the server and first client render agree. */
function useElapsed(since:number|undefined,running:boolean){
 const [now,setNow]=useState<number|null>(null);
 useEffect(()=>{if(!running)return;setNow(Date.now());const id=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(id);},[running]);
 return since===undefined||now===null?0:Math.max(0,Math.floor((now-since)/1000));
}

/**
 * Pending state: shimmering status word with elapsed time, then the streamed reply with a caret.
 * Shimmer text, elapsed timer and the square streaming caret are adapted from "Thinking Indicator" by aadixc0de (chatcn)
 * on 21st.dev (https://21st.dev/@aadixc0de/components/thinking-indicator).
 */
export function ThinkingStatus({label,startedAt,draft}:{label:string;startedAt?:number;draft?:string}){
 const seconds=useElapsed(startedAt,true);
 const text=label||'Lella sta lavorando…';
 return <div className="lella-thinking" role="status" aria-live="polite" aria-atomic="false">
  <span className="sr-only">{draft?'Lella sta scrivendo la risposta':text}</span>
  {draft?<p className="lella-draft" aria-hidden="true">{draft}<span className="lella-caret"/></p>
   :<span className="lella-thinking-line" aria-hidden="true"><span key={text} className="lella-shimmer">{text}</span>{seconds>=4&&<span className="lella-elapsed">{seconds}&nbsp;s</span>}</span>}
 </div>;
}
