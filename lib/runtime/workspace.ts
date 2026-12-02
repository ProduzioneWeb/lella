import {createHash} from 'node:crypto';
import type {NextRequest} from 'next/server';
import type {WorkspaceId} from '../workspaces';
export function requestWorkspace(request:NextRequest):WorkspaceId{
 const value=request.nextUrl.searchParams.get('workspace')||request.headers.get('x-lella-workspace')||'personal';
 if(value!=='personal'&&value!=='business')throw Error('Spazio non valido');return value;
}
/** A workspace is derived from the authenticated owner, never supplied as an owner ID. */
export function workspaceOwner(owner:string,workspace:WorkspaceId){return workspace==='personal'?owner:createHash('sha256').update('lella-workspace:business:'+owner).digest('hex');}
export function scopedOwner(owner:string,request:NextRequest){return workspaceOwner(owner,requestWorkspace(request));}
