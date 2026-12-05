import test from 'node:test';import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';import {moduleLoader} from './server-module-loader.mjs';
// Hosted (Vercel + Supabase) mode with an in-memory stand-in for the secret-gated RPCs.
const env={LELLA_STORAGE:'supabase',LELLA_AUTH_REQUIRED:'true',LELLA_PUBLIC_ORIGIN:'https://lella.example',LELLA_SESSION_SECRET:randomBytes(32).toString('hex'),LELLA_SECURE_KEY:randomBytes(32).toString('hex'),LELLA_SERVICE_SECRET:randomBytes(32).toString('hex'),SUPABASE_URL:'https://db.example',SUPABASE_ANON_KEY:'anon-placeholder'};
const saved={};for(const [k,v] of Object.entries(env)){saved[k]=process.env[k];process.env[k]=v;}
test.after(()=>{for(const [k,v] of Object.entries(saved)){if(v===undefined)delete process.env[k];else process.env[k]=v;}});
const db=new Map(),blobs=new Map(),limits=new Map();let calls=[];
const realFetch=globalThis.fetch;
globalThis.fetch=async(url,init)=>{const u=String(url);if(!u.startsWith('https://db.example/rest/v1/rpc/'))return realFetch(url,init);const fn=u.split('/').at(-1),b=JSON.parse(init.body);calls.push(fn);
 if(b.p_secret!==env.LELLA_SERVICE_SECRET)return new Response('{"message":"unauthorized"}',{status:401});
 const ok=v=>new Response(JSON.stringify(v),{status:200});
 if(fn==='lella_records_load')return ok([...db.values()].filter(r=>b.p_owner_keys.includes(r.owner_key)));
 if(fn==='lella_records_by_name')return ok([...db.values()].filter(r=>r.name===b.p_name));
 if(fn==='lella_record_put'){const store=b.p_kind==='blob'?blobs:db,k=b.p_owner_key+'\0'+b.p_name,prev=store.get(k);if(prev&&prev.user_id!==b.p_user)return new Response('{}',{status:403});store.set(k,{owner_key:b.p_owner_key,name:b.p_name,user_id:b.p_user,payload:b.p_payload});return ok(null);}
 if(fn==='lella_record_delete'){(b.p_kind==='blob'?blobs:db).delete(b.p_owner_key+'\0'+b.p_name);return ok(null);}
 if(fn==='lella_blob_get')return ok(blobs.get(b.p_owner_key+'\0'+b.p_name)?.payload??null);
 if(fn==='lella_rate_hit'){const n=(limits.get(b.p_bucket)||0)+1;limits.set(b.p_bucket,n);return ok(n<=b.p_limit);}
 return new Response('{}',{status:404});};
const load=moduleLoader();
const tokens=load('lib/runtime/session-token.ts'),auth=load('lib/runtime/auth.ts'),store=load('lib/runtime/request-store.ts'),secure=load('lib/agent/secure-store.ts'),threads=load('lib/runtime/threads.ts');
const {NextRequest}=await import('next/server.js');
const userA='11111111-1111-4111-8111-111111111111',userB='22222222-2222-4222-8222-222222222222';
const cookieFor=user=>auth.createAppSession(user,user.slice(0,4)+'@example.com').token;
const request=(cookie,path='/api/threads?id=main')=>new NextRequest('https://lella.example'+path,{headers:{cookie:'lella-browser='+cookie,origin:'https://lella.example',host:'lella.example'}});
test('sealed sessions verify, reject tampering and expiry',()=>{
 const token=cookieFor(userA);assert.match(token,/^v1\./);assert.equal(tokens.openSession(token).userId,userA);
 const tampered=token.slice(0,-2)+(token.endsWith('AA')?'BB':'AA');assert.equal(tokens.openSession(tampered),null);
 assert.equal(tokens.openSession(tokens.sealSession({owner:tokens.ownerForUser(userA),userId:userA,email:'',expires:Date.now()-1})),null);
 assert.equal(tokens.openSession('a'.repeat(64)),null,'legacy local tokens are not accepted in hosted mode');
 assert.throws(()=>auth.resolveOwner(tampered));assert.notEqual(auth.resolveOwner(cookieFor(userA)),auth.resolveOwner(cookieFor(userB)));
});
test('requests only load and write the signed-in user records',async()=>{
 const save=store.withStore(async r=>{const owner=auth.resolveOwner(r.cookies.get('lella-browser').value);threads.mergeThread(owner,'main',[{id:'m-'+owner.slice(0,4),role:'user',content:'private '+owner.slice(0,4)}]);return Response.json({ok:true});});
 const read=store.withStore(async r=>{const owner=auth.resolveOwner(r.cookies.get('lella-browser').value);return Response.json({messages:threads.readThread(owner,'main')});});
 const a=cookieFor(userA),b=cookieFor(userB);
 assert.equal((await save(request(a))).status,200);assert.equal((await save(request(b))).status,200);
 const rows=[...db.values()];assert.equal(rows.length,2);assert.deepEqual(new Set(rows.map(r=>r.user_id)),new Set([userA,userB]));
 for(const row of rows)assert.doesNotMatch(row.payload,/private/,'payloads are encrypted before reaching the database');
 const mine=await (await read(request(a))).json(),theirs=await (await read(request(b))).json();
 assert.equal(mine.messages.length,1);assert.equal(theirs.messages.length,1);assert.notEqual(mine.messages[0].content,theirs.messages[0].content);
 // A request carrying user B's cookie cannot read user A's owner key even if it names it.
 const ownerA=auth.resolveOwner(a);const probe=store.withStore(async()=>Response.json({value:secure.getSecure(ownerA,'thread-main')}));
 assert.equal((await (await probe(request(b))).json()).value,null);
});
test('no session means nothing is loaded; storage outside a request fails closed',async()=>{
 calls=[];const handler=store.withStore(async()=>Response.json({ok:true}));await handler(new NextRequest('https://lella.example/api/x'));
 assert.ok(!calls.includes('lella_records_load'));
 assert.throws(()=>secure.putSecure('someone','x',1));assert.equal(secure.getSecure('someone','x'),null);
});
test('large files are stored separately and fetched only on demand',async()=>{
 const attachments=load('lib/agent/attachments.ts');const a=cookieFor(userA);let id;
 await store.withStore(async r=>{const owner=auth.resolveOwner(r.cookies.get('lella-browser').value);id=attachments.saveAttachment(owner,'note.txt',Buffer.from('ciao')).id;return Response.json({});})(request(a));
 assert.equal(blobs.size,1);
 const out=await store.withStore(async r=>{const owner=auth.resolveOwner(r.cookies.get('lella-browser').value);const before=attachments.readAttachment(owner,id);await store.prefetchSecure(owner,['attachment-'+id]);return Response.json({before,info:attachments.attachmentInfo(owner,id)?.name,after:Buffer.from(attachments.readAttachment(owner,id).data,'base64').toString()});})(request(a));
 const body=await out.json();assert.equal(body.before,null);assert.equal(body.info,'note.txt');assert.equal(body.after,'ciao');
});
test('rate limits are shared and enforced',async()=>{for(let i=0;i<3;i++)assert.equal(await store.rateLimit('t',3,60),true);assert.equal(await store.rateLimit('t',3,60),false);});
test('hosted browser and code sandbox fail closed without Browserbase/Docker',async()=>{
 process.env.VERCEL='1';try{const {createBrowser}=load('lib/browser-session.ts');await assert.rejects(()=>createBrowser(),/Browserbase/);const {runCode}=load('lib/runtime/sandbox.ts');process.env.LELLA_SANDBOX_ENABLED='true';await assert.rejects(()=>runCode('print(1)',new AbortController().signal),/sandbox/i);}finally{delete process.env.VERCEL;delete process.env.LELLA_SANDBOX_ENABLED;}
});
test('cron endpoint requires CRON_SECRET',async()=>{
 const {GET}=load('app/api/cron/routines/route.ts');process.env.CRON_SECRET=randomBytes(32).toString('hex');
 try{assert.equal((await GET(new NextRequest('https://lella.example/api/cron/routines'))).status,401);assert.equal((await GET(new NextRequest('https://lella.example/api/cron/routines',{headers:{authorization:'Bearer wrong'}}))).status,401);}finally{delete process.env.CRON_SECRET;}
});
