import {getSecure,putSecure} from './secure-store';
import {randomBytes} from 'node:crypto';
type Artifact={owner:string;title:string;format:'txt'|'csv'|'json'|'html';content:string;created:number};
const root=globalThis as typeof globalThis & {lellaArtifacts?:Map<string,Artifact>};
const store=root.lellaArtifacts??=new Map<string,Artifact>();
export function createArtifact(owner:string,input:Record<string,unknown>){
 for(const [id,a] of store)if(Date.now()-a.created>86400000)store.delete(id);
 const {title,format,content}=input;
 if(typeof title!=='string'||!title.trim()||title.length>160||typeof content!=='string'||!content.trim()||content.length>100000||!['txt','csv','json','html'].includes(String(format)))throw Error('Invalid artifact');
 if(format==='json')JSON.parse(content);
 if(store.size>=200||[...store.values()].filter(a=>a.owner===owner).length>=30)throw Error('Artifact storage limit reached');
 const saved=getSecure<string[]>(owner,'artifact-index')||[];if(saved.length>=200)throw Error('Limite file raggiunto');
 const id=randomBytes(24).toString('hex');store.set(id,{owner,title,format:format as Artifact['format'],content,created:Date.now()});putSecure(owner,'artifact-'+id,store.get(id));putSecure(owner,'artifact-index',[...saved,id]);return {id,title,format};
}
export function artifactExists(owner:string,id:string){const a=store.get(id);if(a)return a.owner===owner;return /^[a-f0-9]{48}$/.test(id)&&(getSecure<string[]>(owner,'artifact-index')||[]).includes(id);}
export function readArtifact(owner:string,id:string){const a=store.get(id)||getSecure<Artifact>(owner,'artifact-'+id);if(!a||a.owner!==owner)return undefined;return a;}
export const artifactTool={name:'create_artifact',description:'Create an actual downloadable text, CSV spreadsheet, JSON file or static HTML mini-website. Use for explicitly requested deliverables, not ordinary facts. HTML runs without scripts, forms, external resources or network access. Returns a real URL for a files/page card. Never claim PDF or XLSX: those formats are unavailable.',input_schema:{type:'object',properties:{title:{type:'string'},format:{enum:['txt','csv','json','html']},content:{type:'string',description:'Complete content, no placeholders. CSV formula-like values must be escaped as text. HTML should be self-contained with inline CSS, no scripts.'}},required:['title','format','content']}};
