import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
import {hardenSupervisorEnvironment} from '../deployment/openbot/harden-supervisor.mjs';
const {computerId,connectComputer}=moduleLoader()('lib/openbot/client.ts');
test('computer profiles are scoped to owner and task key',()=>{
 const a=computerId('owner-a','task');assert.match(a,/^[a-f0-9]{48}$/);
 assert.equal(a,computerId('owner-a','task'));assert.notEqual(a,computerId('owner-b','task'));assert.notEqual(a,computerId('owner-a','other'));assert.throws(()=>computerId('','task'));
});
test('supervisor patch fails closed on changed upstream source',()=>{
 assert.throws(()=>hardenSupervisorEnvironment('changed upstream'));
 const result=hardenSupervisorEnvironment('const computerToken = env.COMPUTER_TOKEN?.trim() || undefined;');assert.match(result,/createHmac/);assert.match(result,/opendots-computer:/);
});
test('invalid identities fail before network access',async()=>{await assert.rejects(connectComputer('../other'),/Invalid computer/);});
test('credentials cannot be forwarded to an arbitrary supervisor',async()=>{
 const previous=process.env.LELLA_OPENBOT_URL;process.env.LELLA_OPENBOT_URL='https://example.com';
 try{await assert.rejects(connectComputer(computerId('owner','task')),/local endpoint/);}finally{if(previous===undefined)delete process.env.LELLA_OPENBOT_URL;else process.env.LELLA_OPENBOT_URL=previous;}
});
test('offline supervisor fails with a safe infrastructure error, without retrying',async()=>{
 const oldFetch=globalThis.fetch;const keys=['LELLA_OPENBOT_SUPERVISOR_TOKEN','LELLA_OPENBOT_COMPUTER_SECRET'];const previous=keys.map(k=>process.env[k]);let calls=0;
 for(const k of keys)process.env[k]='fixture-secret-not-real-'.repeat(2);
 globalThis.fetch=async()=>{calls++;throw new TypeError('fetch failed: private transport details');};
 try{await assert.rejects(connectComputer(computerId('owner','task')),e=>e.code==='browser_runtime_unavailable'&&!e.message.includes('private transport'));assert.equal(calls,1);}
 finally{globalThis.fetch=oldFetch;keys.forEach((k,i)=>{if(previous[i]===undefined)delete process.env[k];else process.env[k]=previous[i];});}
});
