import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from './server-module-loader.mjs';

test('warm takeover commands do not restore unrelated saved computers; cold commands target their own session',async()=>{
 let connected=true;
 const restores=[],commands=[];
 const {POST}=moduleLoader({
  [path.resolve('lib/runtime/access.ts')]:{localOwner:()=> 'fixture-owner'},
  [path.resolve('lib/runtime/auth.ts')]:{allowedOrigin:()=>true},
  [path.resolve('lib/browser-session.ts')]:{
   ownedBrowserSession:()=>connected?{browser:{isConnected:()=>true}}:undefined,
   restoreOwnerSessions:async(...args)=>{restores.push(args);},
  },
  [path.resolve('lib/browser-interaction.ts')]:{browserInteraction:async(owner,body)=>{commands.push([owner,body.action]);return {ok:true};}},
 })('app/api/browser/route.ts');
 const liveUrl='http://127.0.0.1:3000/api/browser/view/fixture';
 const call=action=>POST(new NextRequest('http://127.0.0.1:3000/api/browser',{method:'POST',body:JSON.stringify({action,liveUrl})}));
 for(const action of ['frame','input','take-control','session-state','resume'])assert.equal((await call(action)).status,200);
 assert.deepEqual(restores,[]);
 assert.equal(commands.length,5);
 connected=false;
 assert.equal((await call('frame')).status,200);
 assert.deepEqual(restores,[['fixture-owner',liveUrl]]);
});
