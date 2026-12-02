import {localFetch as fetch} from './local-http.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const base=process.env.TEST_BASE_URL||process.env.TEST_ORIGIN||'http://127.0.0.1:3000';
const requestOrigin=process.env.TEST_REQUEST_ORIGIN||base;
test('chat rejects foreign origins before contacting provider',async()=>{
 const res=await fetch(base+'/api/chat',{method:'POST',headers:{origin:'https://foreign.example','content-type':'application/json'},body:'{}'});
 assert.equal(res.status,403);
});
test('chat same-origin request reaches validation or setup check',async()=>{
 const res=await fetch(base+'/api/chat',{method:'POST',headers:{origin:requestOrigin,host:new URL(requestOrigin).host,'content-type':'application/json'},body:'{}'});
 assert.ok([400,503].includes(res.status),`Unexpected ${res.status}`);
 assert.equal(res.headers.get('cache-control'),'no-store');
 const body=await res.json();assert.equal(typeof body.error,'string');assert.equal(body.text,undefined);
});
