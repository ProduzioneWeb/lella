import {lookup} from 'node:dns/promises';
import {request as httpsRequest} from 'node:https';
import {request as httpRequest} from 'node:http';
export type LinkPreview={image?:string};
function publicAddress(address:string){const [a,b]=address.split('.').map(Number);return a>0&&a!==10&&a!==127&&a<224&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&[0,168].includes(b))&&!(a===100&&b>=64&&b<=127)&&!(a===198&&[18,19].includes(b));}
async function destination(value:string){const url=new URL(value);if(!['https:','http:'].includes(url.protocol)||url.username||url.password||(url.port&&!['80','443'].includes(url.port)))throw Error('Invalid preview URL');const addresses=await lookup(url.hostname,{all:true,family:4});if(!addresses.length||addresses.some(a=>!publicAddress(a.address)))throw Error('Private preview URL');return {url,address:addresses[0].address};}
// Pin the validated IPv4 address to the request to prevent DNS rebinding.
async function html(value:string,redirects=0):Promise<{text:string;url:string}>{
 const {url,address}=await destination(value);
 return new Promise((resolve,reject)=>{
  const req=(url.protocol==='https:'?httpsRequest:httpRequest)(url,{headers:{Accept:'text/html','User-Agent':'Lella-Link-Preview/1.0'},lookup:(_hostname,options,callback)=>{if(typeof options==='object'&&options.all)callback(null,[{address,family:4}]);else callback(null,address,4);}},res=>{
   if([301,302,303,307,308].includes(res.statusCode||0)){res.resume();if(redirects>=2||!res.headers.location){reject(Error('Preview redirect'));return;}try{resolve(html(new URL(res.headers.location,url).href,redirects+1));}catch(error){reject(error);}return;}
   if(res.statusCode!==200||!/^text\/html/i.test(String(res.headers['content-type']))){res.resume();reject(Error('No HTML preview'));return;}
   let size=0;const chunks:Buffer[]=[];
   res.on('data',(part:Buffer)=>{size+=part.length;if(size>512000){req.destroy(Error('Preview too large'));return;}chunks.push(part);});
   res.on('end',()=>resolve({text:Buffer.concat(chunks).toString('utf8'),url:url.href}));res.on('error',reject);
  });const deadline=setTimeout(()=>req.destroy(Error('Preview timeout')),8000);req.on('close',()=>clearTimeout(deadline));req.setTimeout(5000,()=>req.destroy(Error('Preview timeout')));req.on('error',reject);req.end();
 });
}
export function previewImage(html:string,base:string){
 const decode=(s:string)=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 for(const tag of html.match(/<meta\b[^>]*>/gi)||[]){const attrs=new Map([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3])]));if(['og:image','twitter:image'].includes(attrs.get('property')||attrs.get('name')||'')){const image=attrs.get('content');if(image){try{const url=new URL(image,base);if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;}catch{}}}}
 return undefined;
}
export async function readLinkPreview(value:string):Promise<LinkPreview>{const page=await html(value),image=previewImage(page.text,page.url);if(!image)return {};await destination(image);return {image};}
