import type {Page} from 'playwright-core';
import {createHash} from 'node:crypto';
import {MAX_ATTACHMENT_BYTES,readAttachment,saveAttachment,type AttachmentInfo} from './agent/attachments';
import {getSecure,putSecure} from './agent/secure-store';

// Only retrieve a PDF already opened by this user's browser. No model-supplied
// download URL, credentials, file contents or signed URL enter chat/logs.
export async function isBrowserPdf(page:Page):Promise<boolean>{
 return page.evaluate(()=>document.contentType==='application/pdf').catch(()=>false);
}
const pending=new Map<string,Promise<AttachmentInfo>>();
export async function saveBrowserPdf(owner:string,page:Page,validateUrl:(url:string)=>Promise<string>):Promise<AttachmentInfo>{
 const url=page.url();
 if(!await isBrowserPdf(page))throw Error('Documento PDF non disponibile nella pagina corrente.');
 const key='browser-pdf-'+createHash('sha256').update(url).digest('hex');
 const flight=owner+'|'+key;
 const existing=pending.get(flight);if(existing)return existing;
 const work=(async()=>{
  const bytes=await readBrowserPdf(page,validateUrl);
  if(page.url()!==url)throw Error('La pagina è cambiata. Riapri il documento e riprova.');
   // URLs may be reused for a newer statement. Dedupe actual bytes, never
   // return an old document solely because its download URL is unchanged.
   const contentKey='browser-pdf-content-'+createHash('sha256').update(bytes).digest('hex');
   const cached=getSecure<{id:string}>(owner,contentKey);
   if(cached){const file=readAttachment(owner,cached.id);if(file){const {data:_,...info}=file;return info;}}
   const info=saveAttachment(owner,'Documento-'+new URL(url).hostname+'.pdf',bytes);
   putSecure(owner,contentKey,{id:info.id});return info;

 })();
 pending.set(flight,work);
 try{return await work;}finally{pending.delete(flight);}
}

/** Read only the already open PDF, preserving authenticated session cookies. */
export async function readBrowserPdf(page:Page,validateUrl:(url:string)=>Promise<string>):Promise<Buffer>{
 const url=page.url();
 if(!await isBrowserPdf(page))throw Error('Documento PDF non disponibile nella pagina corrente.');
  // Validate before sending the authenticated request. Redirects are refused:
  // a login/error redirect must never be presented as the requested PDF.
  await validateUrl(url);
  const response=await page.context().request.get(url,{timeout:15000,maxRedirects:0});
  try{
   if(response.status()!==200||!/^application\/pdf(?:;|$)/i.test(response.headers()['content-type']||''))throw Error('Il sito non ha restituito il PDF. Riapri il documento dalla pagina originale.');
   if(Number(response.headers()['content-length'])>MAX_ATTACHMENT_BYTES)throw Error('Il PDF supera il limite di 5 MB.');
   const bytes=await response.body();
   if(bytes.length>MAX_ATTACHMENT_BYTES)throw Error('Il PDF supera il limite di 5 MB.');
   if(bytes.subarray(0,5).toString()!=='%PDF-')throw Error('Il sito non ha restituito un PDF valido.');
   if(page.url()!==url)throw Error('La pagina è cambiata. Riapri il documento e riprova.');
   return bytes;
  }finally{await response.dispose();}
}
