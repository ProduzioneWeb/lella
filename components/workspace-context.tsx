"use client";
import {createContext,useContext,useMemo} from 'react';
import {workspaceUrl,type WorkspaceId} from '../lib/workspaces';
export const WorkspaceContext=createContext<WorkspaceId>('personal');
export const useWorkspace=()=>useContext(WorkspaceContext);
export function useWorkspaceFetch(){const workspace=useWorkspace();return useMemo(()=>((input:RequestInfo|URL,init?:RequestInit)=>{
 const origin=typeof window==='undefined'?undefined:window.location.origin;
 if(input instanceof Request){const scoped=workspaceUrl(input.url,workspace,origin);return globalThis.fetch(scoped===input.url?input:new Request(scoped,input),init);}
 return globalThis.fetch(workspaceUrl(String(input),workspace,origin),init);
}) as typeof fetch,[workspace]);}
export function useWorkspaceUrl(){const workspace=useWorkspace();return (url:string)=>workspaceUrl(url,workspace,typeof window==='undefined'?undefined:window.location.origin);}
