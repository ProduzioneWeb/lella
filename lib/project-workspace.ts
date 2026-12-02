export type ProjectChat={id:string;name:string};
export type Project={id:string;name:string;chats:ProjectChat[]};
const validId=(id:unknown):id is string=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id)&&id!=='main'&&id!=='work-main';
/** Legacy projects used their project ID as the only chat ID. Keep it intact. */
export function readProjects(input:unknown):Project[]{
 if(!Array.isArray(input))return [];
 const ids=new Set<string>();const threads=new Set<string>();
 return input.flatMap(p=>{
  if(!p||!validId(p.id)||ids.has(p.id)||typeof p.name!=='string')return [];
  ids.add(p.id);
  const source=Array.isArray(p.chats)?p.chats:[{id:p.id,name:'Conversazione del progetto'}];
  const chats=source.flatMap((c:ProjectChat)=>{if(!c||!validId(c.id)||threads.has(c.id)||typeof c.name!=='string')return [];threads.add(c.id);return [{id:c.id,name:c.name.trim().slice(0,80)||'Nuova chat'}];});
  return [{id:p.id,name:p.name.trim().slice(0,80)||'Progetto senza titolo',chats}];
 });
}
export function projectPath(id:string){return '/app/projects/'+encodeURIComponent(id);}
export function chatPath(project:string,chat:string){return projectPath(project)+'/chat/'+encodeURIComponent(chat);}
