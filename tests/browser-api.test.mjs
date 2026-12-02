import {localFetch as fetch} from './local-http.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const base=process.env.TEST_BASE_URL||process.env.TEST_ORIGIN||'http://127.0.0.1:3000';
const requestOrigin=process.env.TEST_REQUEST_ORIGIN||base;
async function call(body,origin=requestOrigin){return fetch(base+'/api/browser',{method:'POST',headers:{origin,host:new URL(requestOrigin).host,'content-type':'application/json'},body:JSON.stringify(body)});}
test('browser rejects cross-origin creation',async()=>assert.equal((await call({action:'start'},'https://foreign.example')).status,403));
test('browser rejects invalid actions',async()=>assert.equal((await call({action:'execute'})).status,400));
test('browser cannot read a session without its cookie',async()=>{const r=await call({action:'read'});assert.equal(r.status,401);assert.match((await r.json()).error,/Sessione richiesta/);});
