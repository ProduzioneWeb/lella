import test from 'node:test';
import assert from 'node:assert/strict';
import {fixtureResponseHeaders} from '../scripts/native-fixture-headers.mjs';

test('native fixture never forwards application session cookies to the shared host',()=>{
 const upstream=new Headers({'Content-Type':'text/html','Set-Cookie':'lella-browser=test-owner; HttpOnly; Path=/','Content-Length':'42','Content-Encoding':'gzip','Transfer-Encoding':'chunked','Cache-Control':'public,max-age=3600'});
 upstream.append('Set-Cookie','another-session=test; Path=/');
 const result=fixtureResponseHeaders(upstream);
 assert.equal(result['set-cookie'],undefined);
 assert.equal(result['content-type'],'text/html');
 assert.equal(result['cache-control'],'no-store');
 for(const name of ['content-length','content-encoding','transfer-encoding']) assert.equal(result[name],undefined);
 assert.ok(upstream.has('set-cookie'));
});
