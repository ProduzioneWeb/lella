import {createServer} from 'node:http';
import {chromium} from 'playwright-core';
import {moduleLoader} from './server-module-loader.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
// Controlled HTTP fixture, no external service, model calls or private documents.
const parts=['%PDF-1.4\n'],offsets=[0];
const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Contents 4 0 R >>','<< /Length 0 >>\nstream\n\nendstream'];
for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(parts.join('')));parts.push(`${i+1} 0 obj\n${objects[i]}\nendobj\n`);}
const xref=Buffer.byteLength(parts.join(''));parts.push(`xref\n0 5\n0000000000 65535 f \n${offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);const pdf=Buffer.from(parts.join(''));
let authenticatedGets=0,saved;
const server=createServer((req,res)=>{if(req.url!=='/document.pdf'){res.writeHead(404);res.end();return;}if(!req.headers.cookie?.includes('fixture=session')){res.writeHead(401);res.end();return;}authenticatedGets++;res.writeHead(200,{'content-type':'application/pdf','content-length':pdf.length});res.end(pdf);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const url=`http://127.0.0.1:${server.address().port}/document.pdf`;
 const context=await browser.newContext();await context.addCookies([{name:'fixture',value:'session',url}]);const page=await context.newPage();await page.goto(url);
 const load=moduleLoader({[path.resolve('lib/agent/secure-store.ts')]:{getSecure:()=>null,putSecure:()=>{}},[path.resolve('lib/agent/attachments.ts')]:{MAX_ATTACHMENT_BYTES:5*1024*1024,readAttachment:()=>null,saveAttachment:(owner,name,bytes)=>{saved=bytes;return {id:'fixture',name,mime:'application/pdf',size:bytes.length};}}});
 const {saveBrowserPdf,isBrowserPdf}=load('lib/browser-document.ts');assert.equal(await isBrowserPdf(page),true);
 const file=await saveBrowserPdf('fixture-owner',page,async candidate=>{assert.equal(candidate,url);return candidate;});
 assert.deepEqual(saved,pdf);assert.equal(file.size,pdf.length);assert.ok(authenticatedGets>=2,'browser and recovery both request the authenticated document');
 console.log('PASS: real Chromium PDF detection, authenticated GET and exact byte preservation');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
