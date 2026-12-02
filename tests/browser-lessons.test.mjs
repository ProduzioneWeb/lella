import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const data=new Map(),load=moduleLoader({[path.resolve('lib/agent/secure-store.ts')]:{getSecure:(o,k)=>structuredClone(data.get(o+k)),putSecure:(o,k,v)=>data.set(o+k,structuredClone(v))}});
const {noteBrowserTechnique,learnFromVerifiedBrowserTask:learn,browserLessons:list,manageBrowserLessons:manage}=load('lib/agent/browser-lessons.ts');
const job=(extra={})=>({id:'task',threadId:'work',status:'completed',state:'completed',outcome:'verified',verification:{at:Date.now(),url:'https://example.org/done',evidenceHash:'a'.repeat(64)},learningTrace:noteBrowserTechnique([],'https://example.org/form?secret=fixture','select',{id:'private-selector',tag:'SELECT'}),...extra});
test('stores only structural technique and exact origin, not inputs, selectors or URL paths',()=>{
 const trace=job().learningTrace;
 assert.deepEqual(trace,[{origin:'https://example.org',technique:'native-select'}]);
 assert.deepEqual(noteBrowserTechnique(trace,'https://example.org','fill',{tag:'INPUT'}),trace);
 assert.deepEqual(noteBrowserTechnique(trace,'https://example.org','payment'),trace);
 assert.deepEqual(noteBrowserTechnique([],'https://user:secret@example.org','scroll'),[]);
 assert.deepEqual(noteBrowserTechnique([],'http://localhost','scroll'),[]);
 assert.equal(learn('safe',job()),1);assert.equal(learn('safe',job()),0);
 assert.equal(list('safe','work','https://example.org/new').length,1);
 for(const forbidden of ['private-selector','secret=fixture','/form','/done'])assert.ok(!JSON.stringify([...data]).includes(forbidden));
});
test('rejects unverified, pending, cancelled, recovery and failed tasks',()=>{
 for(const change of [{status:'interrupted'},{state:'cancelled'},{outcome:'uncertain'},{verification:undefined},{pendingAction:'send'},{verificationOnly:true},{status:'approval'},{threadId:undefined}])assert.equal(learn('failed',job(change)),0);
 assert.deepEqual(list('failed','work'),[]);
});
test('isolates users, chats and origins, expires hints, and forget pauses future collection',()=>{
 learn('isolated',job());assert.deepEqual(list('other','work'),[]);assert.deepEqual(list('isolated','personal'),[]);assert.deepEqual(list('isolated','work','https://different.example'),[]);
 assert.throws(()=>manage('isolated','work','forget','Do not forget these lessons'));
 manage('isolated','work','forget','Forget the browser lessons');assert.deepEqual(list('isolated','work'),[]);assert.equal(learn('isolated',job({id:'new-task'})),0);
 assert.throws(()=>manage('isolated','work','resume','Do not resume learning'));
 manage('isolated','work','resume','Resume browser learning');assert.equal(learn('isolated',job({id:'new-task'})),1);
 const now=Date.now;try{Date.now=()=>now()+91*86400000;assert.deepEqual(list('isolated','work'),[]);}finally{Date.now=now;}
});
