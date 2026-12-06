import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
/**
 * Server-side page reader for the chat agent. It replaces the model provider's own fetcher, which many
 * government and municipal sites refuse (url_not_accessible). Public pages only: http(s), no private
 * networks (checked on every redirect hop), bounded size and time, no credentials or cookies.
 */
export const fetchPageTool={name:'fetch_page',description:'Read one public web page that already appeared in this conversation (a search result, a link on a page you read, or a link the user sent) and get its text and links. Use it to verify fees, documents, deadlines, opening hours and booking links before answering. One url per call; you may call it for several pages at once.',input_schema:{type:'object',properties:{url:{type:'string',description:'Absolute http(s) URL seen earlier in this conversation'}},required:['url'],additionalProperties:false}};
const BROWSER_HEADERS={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36','Accept':'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5','Accept-Language':'it-IT,it;q=0.9,en;q=0.6','Cache-Control':'no-cache','Upgrade-Insecure-Requests':'1'};
const MAX_BYTES=2_500_000,MAX_TEXT=14000,MAX_HOPS=5,HOP_TIMEOUT_MS=9000;
export class PageUnreadable extends Error{constructor(message:string,public status?:number){super(message);}}
/** True for loopback, private, link-local, carrier-grade NAT, multicast and metadata addresses. */
export function privateAddress(address:string):boolean{
 const a=address.toLowerCase().replace(/^\[|\]$/g,'');
 if(isIP(a)===6){
  if(a==='::'||a==='::1'||a.startsWith('fe80')||a.startsWith('fc')||a.startsWith('fd')||a.startsWith('ff'))return true;
  const mapped=a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);return mapped?privateAddress(mapped[1]):false;
 }
 const p=a.split('.').map(Number);if(p.length!==4||p.some(n=>!Number.isInteger(n)||n<0||n>255))return true;
 const [x,y]=p;
 return x===0||x===10||x===127||(x===100&&y>=64&&y<=127)||(x===169&&y===254)||(x===172&&y>=16&&y<=31)||(x===192&&y===168)||(x===192&&y===0)||(x===198&&(y===18||y===19)&&process.env.LELLA_FETCH_ALLOW_BENCH_NET!=='1')||x>=224;
}
async function assertPublic(url:URL){
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new PageUnreadable('Only plain public http(s) addresses can be read.');
 if(url.port&&!['80','443'].includes(url.port))throw new PageUnreadable('Only standard web ports can be read.');
 const host=url.hostname.replace(/^\[|\]$/g,'');
 if(!host||host==='localhost'||host.endsWith('.localhost')||host.endsWith('.local')||host.endsWith('.internal'))throw new PageUnreadable('Local addresses cannot be read.');
 if(isIP(host)){if(privateAddress(host))throw new PageUnreadable('Private addresses cannot be read.');return;}
 const records=await lookup(host,{all:true}).catch(()=>{throw new PageUnreadable('The site address could not be resolved.');});
 if(!records.length||records.some(r=>privateAddress(r.address)))throw new PageUnreadable('Private addresses cannot be read.');
}
async function readLimited(response:Response){
 const reader=response.body?.getReader();if(!reader)return '';
 const chunks:Uint8Array[]=[];let size=0;
 for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;chunks.push(part.value);if(size>=MAX_BYTES){await reader.cancel().catch(()=>{});break;}}
 return new TextDecoder('utf-8',{fatal:false}).decode(Buffer.concat(chunks));
}
const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',euro:'€',egrave:'è',eacute:'é',agrave:'à',ograve:'ò',igrave:'ì',ugrave:'ù',rsquo:'’',lsquo:'‘',ndash:'–',mdash:'—',hellip:'…',laquo:'«',raquo:'»',deg:'°'};
const decode=(s:string)=>s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(m,e:string)=>{if(e[0]==='#'){const n=e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10);return Number.isFinite(n)&&n>0&&n<0x110000?String.fromCodePoint(n):' ';}return entities[e.toLowerCase()]??m;});
/** Readable text plus the page's own links. Navigation chrome, scripts and styles are dropped. */
export function extractPage(html:string,base:string){
 const title=decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').replace(/\s+/g,' ').trim()).slice(0,200);
 const body=html.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg|template|iframe|head)[\s\S]*?<\/\1>/gi,' ').replace(/<(nav|footer|aside)[\s\S]*?<\/\1>/gi,' ');
 const core=body.match(/<main[\s\S]*<\/main>/i)?.[0]||(body.search(/<h1[\s>]/i)>=0?body.slice(body.search(/<h1[\s>]/i)):body);
 const links:{label:string;url:string}[]=[];const seen=new Set<string>();
 const withLinks=core.replace(/<a\s[^>]*?href\s*=\s*["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi,(m,href:string,inner:string)=>{
  const label=decode(inner.replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
  try{const u=new URL(decode(href),base);if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password){u.hash='';const key=u.href;if(label&&label.length<=120&&!seen.has(key)&&links.length<60){seen.add(key);links.push({label,url:key});}}}catch{}
  return ' '+label+' ';
 });
 const text=decode(withLinks.replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/section|\/article|\/table|\/ul|\/ol)\b[^>]*>/gi,'\n').replace(/<[^>]+>/g,' ')).replace(/[ \t\f\v\u00a0]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 return {title,text,links};
}
async function getWithRedirects(start:URL,signal:AbortSignal){
 let url=new URL(start.href);if(url.protocol==='http:'&&!isIP(url.hostname)){url.protocol='https:';url.port='';}
 for(let hop=0;hop<=MAX_HOPS;hop++){
  await assertPublic(url);
  const response=await fetch(url,{redirect:'manual',headers:BROWSER_HEADERS,signal:AbortSignal.any([signal,AbortSignal.timeout(HOP_TIMEOUT_MS)])}).catch((error:Error)=>{if(signal.aborted)throw error;throw new PageUnreadable('The site did not answer in time.');});
  if(response.status>=300&&response.status<400&&response.headers.get('location')){url=new URL(response.headers.get('location')!,url);/* Municipal sites often redirect to http:// first; every hop is upgraded to https. */if(url.protocol==='http:'&&!isIP(url.hostname)){url.protocol='https:';url.port='';}continue;}
  return {response,url};
 }
 throw new PageUnreadable('Too many redirects.');
}
/** Third-party reader used only when the site itself blocks automated clients; public pages without query strings. */
async function viaReader(url:URL,signal:AbortSignal){
 if(process.env.LELLA_READER_FALLBACK==='off'||url.search)return null;
 try{
  const response=await fetch('https://r.jina.ai/'+url.href,{headers:{Accept:'text/plain','X-Return-Format':'markdown'},signal:AbortSignal.any([signal,AbortSignal.timeout(14000)])});
  if(!response.ok)return null;const text=(await readLimited(response)).trim();
  if(text.length<300)return null;
  const title=text.match(/^Title:\s*(.+)$/m)?.[1]?.slice(0,200)||'';
  const links=[...text.matchAll(/\[([^\]\n]{2,120})\]\((https?:\/\/[^)\s]+)\)/g)].slice(0,60).map(m=>({label:m[1],url:m[2]}));
  return {title,text:text.replace(/\[([^\]\n]*)\]\((https?:\/\/[^)\s]+)\)/g,'$1'),links};
 }catch{return null;}
}
export type PageResult={url:string;finalUrl:string;title:string;text:string;links:{label:string;url:string}[];truncated:boolean;via:'direct'|'reader'};
export async function fetchPage(address:unknown,signal:AbortSignal):Promise<PageResult>{
 let start:URL;try{start=new URL(String(address));}catch{throw new PageUnreadable('Not an absolute http(s) address.');}
 start.hash='';
 let blocked:PageUnreadable|undefined;
 try{
  const {response,url}=await getWithRedirects(start,signal);
  const type=(response.headers.get('content-type')||'').toLowerCase();
  if(response.ok&&(/html|xml|text\/plain/.test(type)||!type)){
   const raw=await readLimited(response);const page=/html|xml/.test(type)||/^\s*</.test(raw)?extractPage(raw,url.href):{title:'',text:raw.trim(),links:[]};
   if(page.text.length>=200)return {url:start.href,finalUrl:url.href,title:page.title,text:page.text.slice(0,MAX_TEXT),links:page.links,truncated:page.text.length>MAX_TEXT,via:'direct'};
   blocked=new PageUnreadable('The page has almost no readable text (it may need JavaScript).',response.status);
  }else if(response.ok)blocked=new PageUnreadable('This address is a '+(type.split(';')[0]||'non-text')+' file, not a web page.',response.status);
  else blocked=new PageUnreadable('The site answered HTTP '+response.status+'.',response.status);
 }catch(error){if(signal.aborted)throw error;blocked=error instanceof PageUnreadable?error:new PageUnreadable('The page could not be read.');}
 if(blocked.status===undefined||blocked.status===401||blocked.status===403||blocked.status===429||blocked.status>=500||/JavaScript|almost no readable/.test(blocked.message)){
  const reader=await viaReader(start,signal);
  if(reader)return {url:start.href,finalUrl:start.href,title:reader.title,text:reader.text.slice(0,MAX_TEXT),links:reader.links,truncated:reader.text.length>MAX_TEXT,via:'reader'};
 }
 throw blocked;
}
