import {withStore} from '../../../lib/runtime/request-store';
import {NextRequest,NextResponse} from 'next/server';
import {localOwner,limitedBody} from '../../../lib/runtime/access';
import {getSecure,putSecure} from '../../../lib/agent/secure-store';
import {readProjects,type Project} from '../../../lib/project-workspace';
import {readThread,mergeThread} from '../../../lib/runtime/threads';
import {resolveOwner} from '../../../lib/runtime/auth';
import {requestWorkspace} from '../../../lib/runtime/workspace';
const json=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
async function GET_handler(r:NextRequest){try{const owner=localOwner(r);if(requestWorkspace(r)==='business'&&!getSecure(owner,'workspace-migrated')){const previous=readThread(resolveOwner(r.cookies.get('lella-browser')?.value),'work-main');if(previous.length)mergeThread(owner,'work-main',previous);putSecure(owner,'workspace-migrated',true);}return json({projects:getSecure<Project[]>(owner,'workspace-projects')});}catch{return json({error:'Spazio non disponibile'},403);}}
async function POST_handler(r:NextRequest){try{const owner=localOwner(r),data=await limitedBody(r,200000);if(!Array.isArray(data.projects))return json({error:'Progetti non validi'},400);const projects=readProjects(data.projects);if(data.migrate===true&&getSecure(owner,'workspace-projects')!==null)return json({projects:getSecure(owner,'workspace-projects')});putSecure(owner,'workspace-projects',projects);return json({projects});}catch{return json({error:'Salvataggio non riuscito'},400);}}
export const GET=withStore(GET_handler);
export const POST=withStore(POST_handler);
