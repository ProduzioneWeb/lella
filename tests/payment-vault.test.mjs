import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'lella-vault-'));
process.env.LELLA_SECURE_DIRECTORY=dir;
process.on('exit',()=>rmSync(dir,{recursive:true,force:true}));
const load=moduleLoader(),vault=load('lib/payments/vault.ts'),auth=load('lib/runtime/auth.ts');
const configure=()=>Object.assign(process.env,{LELLA_PAYMENT_VAULT:'vgs',LELLA_PUBLIC_ORIGIN:'https://lella.example',VGS_VAULT_ID:'tntFixture123',VGS_ENVIRONMENT:'sandbox',VGS_INBOUND_ROUTE_ID:'fixture-route-id',VGS_CALLBACK_SECRET:'a'.repeat(64)});
const aliases={card_holder:'tok_sandbox_holderFixture123',card_number:'tok_sandbox_numberFixture123',card_expiry:'tok_sandbox_expiryFixture123'};
test('disabled until every setting exists; no secret in readiness output',()=>{
 delete process.env.LELLA_PAYMENT_VAULT;
 assert.equal(vault.vaultStatus().configured,false);
 assert.throws(()=>vault.beginCardCapture('owner',true),/not configured/);
 configure();assert.equal(vault.vaultStatus().configured,true);
 assert.equal(vault.vaultStatus().checkoutEnabled,false);
 assert.ok(!JSON.stringify(vault.vaultStatus()).includes(process.env.VGS_CALLBACK_SECRET));
 assert.equal(vault.validVaultCallback(null),false);assert.equal(vault.validVaultCallback('b'.repeat(64)),false);
 assert.equal(vault.validVaultCallback(process.env.VGS_CALLBACK_SECRET),true);
});
test('consented capture persists aliases encrypted, returns no aliases, isolates owners and rejects replay',()=>{
 configure();assert.throws(()=>vault.beginCardCapture('owner',false),/consent/);
 const capture=vault.beginCardCapture('owner',true);
 const saved=vault.completeCardCapture({intent:capture.intent,...aliases});
 assert.equal(saved.saved,true);
 assert.throws(()=>vault.completeCardCapture({intent:capture.intent,...aliases}));
 const cards=moduleLoader()('lib/payments/vault.ts').listSavedCards('owner');
 assert.equal(cards.length,1);assert.equal(cards[0].id,saved.id);
 assert.ok(!JSON.stringify(cards).includes('tok_'));assert.deepEqual(vault.listSavedCards('other'),[]);
 assert.equal(vault.forgetSavedCard('other',saved.id).deleted,false);
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.enc')))assert.ok(!readFileSync(path.join(dir,f)).includes(aliases.card_number));
 assert.equal(vault.forgetSavedCard('owner',saved.id).deleted,true);assert.deepEqual(vault.listSavedCards('owner'),[]);
});
test('rejects raw values, extra fields, mixed environments, expired/replaced/cancelled captures',()=>{
 configure();const c=vault.beginCardCapture('invalid',true);
 for(const changes of [{card_number:'4111111111111111'},{card_holder:'Name'},{card_expiry:'12/30'},{cvv:'123'},{otp:'123456'},{owner:'other'},{card_number:'tok_live_numberFixture123'}]){
  assert.throws(()=>vault.completeCardCapture({intent:c.intent,...aliases,...changes}));
 }
 assert.deepEqual(vault.listSavedCards('invalid'),[]);
 const replaced=vault.beginCardCapture('invalid',true);assert.throws(()=>vault.completeCardCapture({intent:c.intent,...aliases}));
 const now=Date.now;try{Date.now=()=>replaced.expires+1;assert.throws(()=>vault.completeCardCapture({intent:replaced.intent,...aliases}),/expired/);}finally{Date.now=now;}
 const cancelled=vault.beginCardCapture('invalid',true);vault.cancelCardCapture('invalid');assert.throws(()=>vault.completeCardCapture({intent:cancelled.intent,...aliases}));
 const changed=vault.beginCardCapture('invalid',true);process.env.VGS_VAULT_ID='tntDifferent123';assert.throws(()=>vault.completeCardCapture({intent:changed.intent,...aliases}));configure();
});
test('HTTP capture requires account, same origin and consent; callback requires route secret',async()=>{
 configure();const route=load('app/api/payments/vault/route.ts'),callback=load('app/api/payments/vault/callback/route.ts');
 const session=auth.createAppSession('account-one','fixture@example.test');
 const request=(body,token=session.token,origin='https://lella.example')=>new NextRequest('https://lella.example/api/payments/vault',{method:'POST',headers:{host:'lella.example',origin,'Content-Type':'application/json',cookie:'lella-browser='+token},body:JSON.stringify(body)});
 assert.equal((await route.POST(request({action:'capture',consent:true},'0'.repeat(64)))).status,401);
 assert.equal((await route.POST(request({action:'capture',consent:true},session.token,'https://evil.example'))).status,403);
 assert.equal((await route.POST(request({action:'capture',consent:false}))).status,400);
 assert.equal((await route.POST(request({action:'capture',consent:true,card_number:'4111111111111111'}))).status,400);
 const response=await route.POST(request({action:'capture',consent:true}));assert.equal(response.status,200);const capture=await response.json();
 const call=(secret)=>new NextRequest('https://lella.example/api/payments/vault/callback',{method:'POST',headers:{'Content-Type':'application/json','x-lella-vault-secret':secret},body:JSON.stringify({intent:capture.intent,...aliases})});
 assert.equal((await callback.POST(call('bad'))).status,401);
 assert.equal((await callback.POST(call(process.env.VGS_CALLBACK_SECRET))).status,200);
 assert.equal((await callback.POST(call(process.env.VGS_CALLBACK_SECRET))).status,400);
 const get=await route.GET(new NextRequest('https://lella.example/api/payments/vault',{headers:{cookie:'lella-browser='+session.token}}));
 assert.equal(get.headers.get('cache-control'),'no-store');assert.equal((await get.json()).cards.length,1);
});
