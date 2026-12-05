import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {Readable} from 'node:stream';
import {moduleLoader} from './server-module-loader.mjs';
const pdf=Buffer.from('%PDF-1.4\nfixture\n%%EOF');
function fixture(){
 const secure=new Map(),attachments=new Map();let count=0;
 const context=new EventEmitter(),page=new EventEmitter();page.context=()=>context;
 const load=moduleLoader({
  [path.resolve('lib/browser-session.ts')]:{publicUrl:async url=>{assert.equal(new URL(url).protocol,'https:');return url;}},
  [path.resolve('lib/agent/secure-store.ts')]:{getSecure:(owner,key)=>secure.get(owner+key),putSecure:(owner,key,data)=>secure.set(owner+key,data)},
  [path.resolve('lib/agent/attachments.ts')]:{MAX_ATTACHMENT_BYTES:1024,readAttachment:(owner,id)=>attachments.get(owner+id),attachmentInfo:(o,id)=>{const f=attachments.get(o+id);if(!f)return null;const {data:_,...info}=f;return info;},saveAttachment:(owner,name,bytes,project)=>{const info={id:String(++count),name,mime:'application/pdf',size:bytes.length,project,created:0};attachments.set(owner+info.id,{...info,data:bytes.toString('base64')});return info;}}
 });
 const api=load('lib/browser-task-download.ts');
 const response=(body=pdf,sourcePage=page)=>({request:()=>({isNavigationRequest:()=>true}),frame:()=>({page:()=>sourcePage}),status:()=>200,headers:()=>({'content-type':'application/pdf','content-disposition':'attachment; filename="F24.pdf"'}),body:async()=>body,url:()=> 'https://download.inps.it/private?token=secret'});
 const download=(body=pdf)=>({createReadStream:async()=>Readable.from([body]),suggestedFilename:()=> 'F24.pdf',url:()=> 'https://download.inps.it/private?token=secret'});
 return {...api,page,context,response,download,attachments};
}
test('captures PDF response from observed action without replaying a request and stores source origin only',async()=>{
 const f=fixture();const result=await f.downloadTaskPdf('owner','thread',f.page,async()=>{f.context.emit('response',f.response());return {changed:true};});
 assert.equal(result.project,'thread');assert.equal(result.source,'https://download.inps.it');assert.equal(result.size,pdf.length);assert.ok(!JSON.stringify(result).includes('secret'));assert.equal(f.context.listenerCount('response'),0);assert.equal(f.page.listenerCount('download'),0);assert.equal(f.savedBrowserFile('other',result.id),null);
});
test('captures native download stream and rejects invalid or oversized documents',async()=>{
 const f=fixture();const file=await f.downloadTaskPdf('owner','thread',f.page,async()=>f.page.emit('download',f.download()));assert.equal(file.name,'F24.pdf');
 for(const body of [Buffer.from('<html>login</html>'),Buffer.from('%PDF-1.4 truncated'),Buffer.alloc(1025)])await assert.rejects(f.downloadTaskPdf('owner','thread',f.page,async()=>f.page.emit('download',f.download(body))));
 assert.equal(f.attachments.size,1);
});
test('deduplicates identical bytes only within the same owner and thread',async()=>{const f=fixture();const get=(owner,thread)=>f.downloadTaskPdf(owner,thread,f.page,async()=>f.page.emit('download',f.download()));const a=await get('a','one');assert.equal((await get('a','one')).id,a.id);assert.notEqual((await get('a','two')).id,a.id);assert.notEqual((await get('b','one')).id,a.id);});
test('ignores unrelated pages and aborts without creating files',async()=>{
 const f=fixture(),controller=new AbortController();
 await assert.rejects(f.downloadTaskPdf('owner','thread',f.page,async()=>{f.context.emit('response',f.response(pdf,{opener:async()=>null}));controller.abort();},controller.signal),/interrotto/);
 assert.equal(f.attachments.size,0);assert.equal(f.context.listenerCount('response'),0);
});
test('does not bypass an approval-bound control',async()=>{const f=fixture();await assert.rejects(f.downloadTaskPdf('owner','thread',f.page,async()=>({approval:true})),/approvazione/);assert.equal(f.attachments.size,0);});
