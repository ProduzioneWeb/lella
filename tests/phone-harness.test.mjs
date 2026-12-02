import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const records=new Map();
const load=moduleLoader({[path.resolve('lib/agent/secure-store.ts')]:{getSecure:(o,k)=>records.get(o+'|'+k)||null,putSecure:(o,k,v)=>records.set(o+'|'+k,structuredClone(v))}});
const {validateGrant,attachPhone,phoneInteraction}=load('lib/phone-harness/session.ts');
test('reject insecure or expired provider grants',()=>{
 for(const url of ['http://api.phone-harness.com/session','https://evil.test/session','https://api.phone-harness.com.evil.test/session','https://api.phone-harness.com/session?token=secret'])assert.throws(()=>validateGrant({url,token:'a'.repeat(32),expires:Date.now()+60000}));
 assert.throws(()=>validateGrant({url:'https://api.phone-harness.com/session',token:'a'.repeat(32),expires:0}));
});
test('embedded phone keeps credentials server-side, isolates owners, and gates input on takeover',async()=>{
 const old=globalThis.fetch;const calls=[];records.set('alice|phone-harness-grant',{url:'https://api.phone-harness.com/control/test',token:'secret-token-for-fixture-only',expires:Date.now()+60000});
 globalThis.fetch=async(url,options)=>{assert.equal(options.redirect,'error');assert.equal(options.headers.authorization,'Bearer secret-token-for-fixture-only');const body=JSON.parse(options.body);calls.push(body);return Response.json({result:body.op==='screen.capture'?{png_b64:'iVBORw0KGgo=',bounds:{x:10,y:20,w:300,h:600}}:body.op==='screen.bounds'?{x:10,y:20,w:300,h:600}:true});};
 try{
 const card=await attachPhone('alice','thread');assert.equal(JSON.stringify(card).includes('secret-token'),false);
 assert.equal((await attachPhone('alice','thread')).liveUrl,card.liveUrl);
 await assert.rejects(attachPhone('alice','other'),/altra chat|altra|un’altra/);
 await assert.rejects(phoneInteraction('bob',{action:'frame',liveUrl:card.liveUrl}),/sessione/);
 await phoneInteraction('alice',{action:'frame',liveUrl:card.liveUrl});
 await assert.rejects(phoneInteraction('alice',{action:'input',liveUrl:card.liveUrl,kind:'click',x:5,y:6}),/controllo manuale/);
 await phoneInteraction('alice',{action:'take-control',liveUrl:card.liveUrl});
 await phoneInteraction('alice',{action:'input',liveUrl:card.liveUrl,kind:'click',x:5,y:6});assert.deepEqual(calls.at(-1),{op:'input.tap',kw:{x:15,y:26}});
 const input={action:'input',liveUrl:card.liveUrl,kind:'text',text:'private fixture'};await phoneInteraction('alice',input);assert.equal(input.text,'');
 await phoneInteraction('alice',{action:'resume',liveUrl:card.liveUrl});
 await assert.rejects(phoneInteraction('alice',{action:'input',liveUrl:card.liveUrl,kind:'click',x:5,y:6}),/controllo manuale/);
 await phoneInteraction('alice',{action:'stop',liveUrl:card.liveUrl});await assert.rejects(phoneInteraction('alice',{action:'frame',liveUrl:card.liveUrl}),/scaduta/);
 }finally{globalThis.fetch=old;}
});
test('cloud API uses saved key, sanitizes account data and discovers HTTPS grants',async()=>{
 const {phoneCloudStatus,discoverPhoneGrant}=load('lib/phone-harness/cloud.ts');const old=globalThis.fetch;
 records.set('cloud-owner|phone-harness-api-key',{key:'test-private-api-key'});
 const calls=[];globalThis.fetch=async(url,options)=>{calls.push(url);assert.equal(options.headers.Authorization,'Bearer test-private-api-key');assert.equal(options.redirect,'error');assert.equal(options.method,undefined);
 if(url.endsWith('/me'))return Response.json({uid:'private-user',email:'private@example.test',available:[{id:'phone',platform:'ios',kind:'device',token:'never-return'}]});
 if(url.endsWith('/sessions'))return Response.json([{id:'live',platform:'ios',control:{url:'https://api.phone-harness.com/control',token:'never-return'}}]);
 return Response.json({id:'live',expires_at:(Date.now()+60000)/1000,control:{url:'https://api.phone-harness.com/control',token:'private-control-token'}});
 };
 try{const status=await phoneCloudStatus('cloud-owner');assert.equal(status.authenticated,true);assert.ok(!JSON.stringify(status).includes('private'));assert.ok(!JSON.stringify(status).includes('never-return'));assert.equal((await discoverPhoneGrant('cloud-owner')).token,'private-control-token');await assert.rejects(phoneCloudStatus('other'),/salva prima/);assert.ok(calls.every(url=>url.startsWith('https://api.phone-harness.com/')));
 globalThis.fetch=async()=>Response.json({token:'secret',error:'private'},{status:401});await assert.rejects(phoneCloudStatus('cloud-owner'),/chiave API rifiutata/);
 }finally{globalThis.fetch=old;}
});
test('Android grants reject local hosts and invalid ports; cloud discovery accepts Android sessions',async()=>{
 for(const host of ['localhost','127.0.0.1','evil.test'])assert.throws(()=>validateGrant({kind:'adb',host,port:5555,code:'test',expires:Date.now()+60000}));
 assert.throws(()=>validateGrant({kind:'adb',host:'device.phone-harness.com',port:0,code:'test',expires:Date.now()+60000}));
 const {discoverPhoneGrant}=load('lib/phone-harness/cloud.ts');const old=globalThis.fetch;
 records.set('android-owner|phone-harness-api-key',{key:'fixture'});
 globalThis.fetch=async(url)=>Response.json(url.endsWith('/sessions')?[{id:'android'}]:{id:'android',expires_at:(Date.now()+60000)/1000,adb:{host:'device.phone-harness.com',port:5555,code:'fixture'}});
 try{const grant=validateGrant(await discoverPhoneGrant('android-owner'));assert.equal(grant.kind,'adb');}finally{globalThis.fetch=old;}
});
