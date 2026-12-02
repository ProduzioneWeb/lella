import test from 'node:test';import assert from 'node:assert/strict';import {moduleLoader} from './server-module-loader.mjs';
const load=moduleLoader();
test('procedure imports require provenance and reject oversized or malformed records',()=>{
 const {validateProcedureRecords}=load('lib/integrations/procedure-knowledge.ts');const row={title:'Residency',description:'Official procedure',sourceUrl:'https://comune.example/servizio',retrievedAt:'2026-10-22'};
 assert.equal(validateProcedureRecords([row]).length,1);
 for(const patch of [{sourceUrl:'javascript:alert(1)'},{sourceUrl:'https://user:pass@example.com'},{retrievedAt:'unknown'},{description:'x'.repeat(12001)}])assert.throws(()=>validateProcedureRecords([{...row,...patch}]));
});
test('public connectors use fixed sources, expose freshness and cap discovery results',async()=>{
 const {concorsiAdapter,anprDataAdapter}=load('lib/integrations/public-data.ts');const previous=globalThis.fetch;const urls=[];
 globalThis.fetch=async url=>{urls.push(url);return new Response(JSON.stringify(url.includes('concorsi-bridge')?{aggiornato:'2026-07-22',bandi:Array.from({length:20},(_,i)=>({title:'Milano '+i}))}:Array.from({length:40},(_,i)=>({month:i}))));};
 try{const result=await concorsiAdapter.execute({query:'Milano'},new AbortController().signal);assert.equal(result.matches.length,10);assert.equal(result.updatedAt,'2026-07-22');assert.equal(result.total,20);
 const stats=await anprDataAdapter.execute({dataset:'residency'},new AbortController().signal);assert.equal(stats.data.length,24);await assert.rejects(anprDataAdapter.execute({dataset:'../../secret'},new AbortController().signal));assert.ok(urls.every(url=>url.startsWith('https://raw.githubusercontent.com/')));
 }finally{globalThis.fetch=previous;}
});
test('identity preparation is disabled without onboarding and rejects local callbacks',()=>{
 const {identityReadiness}=load('lib/integrations/identity.ts');assert.equal(identityReadiness({}).walletEnabled,false);
 const env={LELLA_IT_WALLET_ENABLED:'true',LELLA_IDENTITY_ONBOARDING_COMPLETE:'true',LELLA_IDENTITY_ENTITY_ID:'https://lella.example',LELLA_IDENTITY_CALLBACK_URL:'http://localhost/callback',LELLA_IDENTITY_TRUST_ANCHOR:'https://trust.example',LELLA_IDENTITY_SIGNING_KEY_REF:'kms:key',LELLA_IDENTITY_TRUST_MARK_REF:'vault:mark'};
 assert.equal(identityReadiness(env).walletEnabled,false);assert.deepEqual(identityReadiness(env).invalid,['LELLA_IDENTITY_CALLBACK_URL']);assert.equal(identityReadiness(env).spidEnabled,false);
});
