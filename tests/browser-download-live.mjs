import assert from 'node:assert/strict';import path from 'node:path';import {readFileSync} from 'node:fs';import {createServer} from 'node:http';import {chromium} from 'playwright-core';import {moduleLoader} from './server-module-loader.mjs';
const pdf=readFileSync('output/playwright/f24/documento-prova.pdf');let posts=0,saved=[];
const server=createServer((req,res)=>{
 if(req.url==='/document'){assert.match(req.headers.cookie||'',/fixture=authenticated/);if(req.method==='POST')posts++;res.writeHead(200,{'content-type':'application/pdf','content-disposition':'attachment; filename="Documento-di-prova.pdf"'});res.end(pdf);return;}
 res.writeHead(200,{'content-type':'text/html'});res.end('<form method="POST" action="/document" target="_blank"><button>Download PDF</button></form>');
});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext({acceptDownloads:true});await context.addCookies([{name:'fixture',value:'authenticated',url:origin}]);const page=await context.newPage();await page.goto(origin);
 const secure=new Map(),files=new Map();const load=moduleLoader({[path.resolve('lib/browser-session.ts')]:{publicUrl:async url=>{assert.equal(new URL(url).origin,origin);return url;}},[path.resolve('lib/agent/secure-store.ts')]:{getSecure:(o,k)=>secure.get(o+k),putSecure:(o,k,v)=>secure.set(o+k,v)},[path.resolve('lib/agent/attachments.ts')]:{MAX_ATTACHMENT_BYTES:5*1024*1024,readAttachment:(o,id)=>files.get(o+id),saveAttachment:(owner,name,bytes,project)=>{const file={id:'file',name,size:bytes.length,mime:'application/pdf',project};saved.push(bytes);files.set(owner+file.id,{...file,data:bytes.toString('base64')});return file;}}});
 const file=await load('lib/browser-task-download.ts').downloadTaskPdf('owner','thread',page,()=>page.getByRole('button',{name:'Download PDF'}).click());
 assert.equal(posts,1,'Never replay the POST');assert.deepEqual(saved[0],pdf);assert.equal(saved.length,1);assert.equal(file.project,'thread');assert.equal(file.source,origin);assert.equal(file.name,'Documento-di-prova.pdf');console.log('PASS: real Chromium authenticated POST → popup download → exact PDF bytes, one request, same context.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
