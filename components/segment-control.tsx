"use client";
import {useState} from "react";
import type {Audience} from "./demo-data";

export function SegmentControl({value,onChange,label,className=""}:{value:Audience;onChange:(value:Audience)=>void;label:string;className?:string}) {
  const [instant,setInstant]=useState(false);
  return <div className={`${className} community-segment`} role="group" aria-label={label} data-selected={value} data-instant={instant} onKeyDown={()=>setInstant(true)} onPointerDown={()=>setInstant(false)}>
    <span className="segment-indicator" aria-hidden="true"/>
    {(["personal","business"] as const).map(option=><button key={option} type="button" aria-pressed={value===option} onClick={()=>onChange(option)}>{option==="personal"?"Personal":"Business"}</button>)}
  </div>;
}
