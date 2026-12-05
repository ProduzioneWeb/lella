import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';

function fixture({status=200,mime='application/pdf',body=Buffer.from('%PDF-1.4\nfixture'),pdf=true,length}={}){
 const secure=new Map(),files=new Map();let requests=0,disposed=0;
 const load=moduleLoader({
  [path.resolve('lib/agent/secure-store.ts')]:{getSecure:(o,k)=>secure.get(o+k),putSecure:(o,k,v)=>secure.set(o+k,v)},
  [path.resolve('lib/agent/attachments.ts')]:{MAX_ATTACHMENT_BYTES:100,readAttachment:(o,id)=>files.get(o+id),attachmentInfo:(o,id)=>{const f=files.get(o+id);if(!f)return null;const {data:_,...info}=f;return info;},saveAttachment:(o,name,bytes)=>{const info={id:String(files.size),name,mime:'application/pdf',size:bytes.length};files.set(o+info.id,{...info,data:bytes.toString('base64')});return info;}},
 });
 const page={url:()=> 'https://example.test/document?private=token',evaluate:async()=>pdf,context:()=>({request:{get:async(url,options)=>{
  requests++;assert.equal(options.maxRedirects,0);assert.equal(options.timeout,15000);
  return {status:()=>status,headers:()=>({'content-type':mime,'content-length':String(length??body.length)}),body:async()=>body,dispose:async()=>{disposed++;}};
 }}})};
 return {save:load('lib/browser-document.ts').saveBrowserPdf,page,files,requests:()=>requests,disposed:()=>disposed};
}
test('deduplicates concurrent retrievals and keeps saved content owner-scoped',async()=>{
 const f=fixture();let validations=0;const validate=async u=>{validations++;return u;};
 const [a,b]=await Promise.all([f.save('alice',f.page,validate),f.save('alice',f.page,validate)]);
 assert.deepEqual(a,b);assert.equal(f.requests(),1);assert.equal(f.disposed(),1);assert.equal(validations,1);assert.equal('data' in a,false);
 assert.deepEqual(await f.save('alice',f.page,validate),a);assert.equal(f.requests(),2);
 await f.save('bob',f.page,validate);assert.equal(f.requests(),3);assert.equal(f.files.size,2);
});
for(const [name,options] of [['HTML login',{mime:'text/html'}],['redirect',{status:302}],['fake PDF',{body:Buffer.from('<html>login</html>')}],['oversize',{length:101}]]){
 test('refuses '+name,async()=>{const f=fixture(options);await assert.rejects(f.save('alice',f.page,async u=>u));assert.equal(f.files.size,0);assert.equal(f.disposed(),1);});
}
test('refuses non-PDF pages and private URL validation failures before requesting',async()=>{
 const f=fixture({pdf:false});await assert.rejects(f.save('a',f.page,async u=>u));assert.equal(f.requests(),0);
 const g=fixture();await assert.rejects(g.save('a',g.page,async()=>{throw Error('private');}));assert.equal(g.requests(),0);
});
test('navigation during download prevents saving stale document',async()=>{
 const f=fixture();let calls=0;f.page.url=()=>++calls===1?'https://example.test/one':'https://example.test/two';
 await assert.rejects(f.save('a',f.page,async u=>u));assert.equal(f.files.size,0);assert.equal(f.disposed(),1);
});

test('same URL returning new PDF bytes never reuses the older attachment',async()=>{
 const f=fixture(),validate=async u=>u;
 const first=await f.save('alice',f.page,validate);
 f.page.context=()=>({request:{get:async()=>({status:()=>200,headers:()=>({'content-type':'application/pdf'}),body:async()=>Buffer.from('%PDF-1.4\nnew statement'),dispose:async()=>{}})}});
 const second=await f.save('alice',f.page,validate);
 assert.notEqual(first.id,second.id);assert.equal(f.files.size,2);
});
