export type WorkspaceId='personal'|'business';
export const workspaceLabel=(id:WorkspaceId)=>id==='business'?'Lavoro':'Personale';
export const workspacePath=(id:WorkspaceId,page='chat')=>`/app/${id}/${page}`;
/** Scope only Lella API URLs. Never send workspace parameters to external services. */
export function workspaceUrl(input:string,workspace:WorkspaceId,origin?:string){
 const relative=input.startsWith('/api/');
 if(!relative&&!origin)return input;
 const url=new URL(input,origin||'http://lella.local');
 if(!url.pathname.startsWith('/api/')||(!relative&&url.origin!==origin))return input;
 url.searchParams.set('workspace',workspace);
 return relative?url.pathname+url.search+url.hash:url.href;
}
export function parseWorkspacePath(path:string){
 const parts=path.split('/').filter(Boolean);const workspace:WorkspaceId=parts[1]==='business'||parts[1]==='work'?'business':'personal';
 const scoped=parts[1]==='personal'||parts[1]==='business';
 const rest=scoped?parts.slice(2):parts[1]==='projects'?parts.slice(1):['chat'];
 return {workspace,page:rest[0]||'home',projectId:rest[0]==='projects'?rest[1]:undefined,chatId:rest[2]==='chat'?rest[3]:undefined};
}
