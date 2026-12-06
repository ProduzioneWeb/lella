import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {moduleLoader} from './server-module-loader.mjs';
const load=moduleLoader();
const draft=load('lib/agent/stream-draft.ts');const page=load('lib/agent/fetch-page.ts');
test('draft preview pulls the first bubble out of partial deliver_response JSON',()=>{
 assert.equal(draft.extractBubbleText('{"notes":{"facts":[]},"sends":[{"type":"answer","te'),'');
 assert.equal(draft.extractBubbleText('{"sends":[{"type":"answer","text":"Ciao Marco, ecco'),'Ciao Marco, ecco');
 assert.equal(draft.extractBubbleText('{"sends":[{"type":"answer","text":"Riga uno\\nriga \\"due\\" \\u00e8 ok","cards":[]}]}'),'Riga uno riga "due" è ok');
 assert.equal(draft.extractBubbleText('{"sends":[{"text":"tronco \\u00'),'tronco ');
});
test('streamed tool inputs expose query and host only when complete',()=>{
 assert.equal(draft.extractQuery('{"query":"carta identità mil'),'');
 assert.equal(draft.extractQuery('{"query":"carta identità Milano"}'),'carta identità Milano');
 assert.equal(draft.extractHost('{"url":"https://www.comune.milano.it/servizi/x"}'),'comune.milano.it');
 assert.equal(draft.extractHost('{"url":"https://www.comu'),'');
});
test('page reader refuses private, loopback and metadata addresses',()=>{
 for(const a of ['127.0.0.1','10.1.2.3','192.168.0.5','172.16.0.1','169.254.169.254','100.64.0.1','0.0.0.0','::1','fe80::1','fc00::1','::ffff:10.0.0.1'])assert.equal(page.privateAddress(a),true,a);
 for(const a of ['8.8.8.8','93.184.216.34','2606:4700:4700::1111'])assert.equal(page.privateAddress(a),false,a);
});
test('page extraction keeps readable text and absolute links, drops scripts and navigation chrome',()=>{
 const html='<html><head><title>Carta d’identità</title><script>evil()</script><style>.x{}</style></head><body><nav>Menu inutile</nav><main><h1>Fare la carta</h1><p>Costo: 22,20 euro.</p><a href="/servizi/prenota">Prenota</a><a href="javascript:alert(1)">no</a></main></body></html>';
 const out=page.extractPage(html,'https://www.comune.milano.it/servizi/fare');
 assert.match(out.text,/22,20 euro/);assert.doesNotMatch(out.text,/evil\(\)/);
 assert.ok(out.links.some(l=>l.url==='https://www.comune.milano.it/servizi/prenota'));
 assert.ok(!out.links.some(l=>/javascript:/.test(l.url)));
 assert.match(out.title,/Carta/);
});
test('page reader rejects non-http and internal URLs before any network access',async()=>{
 for(const u of ['file:///etc/passwd','ftp://example.com/x','http://127.0.0.1/admin','http://localhost:3000','https://169.254.169.254/latest'])await assert.rejects(()=>page.fetchPage(u,new AbortController().signal),u);
});
test('the thinking UI is wired: orb, shimmer, draft, locked chips, no duplicate sends, reduced motion',()=>{
 const thread=readFileSync('components/agent-thread.tsx','utf8');const css=readFileSync('app/app/thinking.css','utf8');const results=readFileSync('components/chat-results.tsx','utf8');
 assert.match(thread,/<LellaOrb animated\/><ThinkingStatus/);
 assert.match(thread,/event\.type==='draft'/);assert.match(thread,/event\.type==='draft_reset'/);
 assert.match(thread,/lastSent\.current\.text===text/);
 assert.match(thread,/disabled=\{!input\.trim\(\)\|\|uploading\|\|busy\}/);
 assert.match(thread,/id!==lastAnswerId\?'hidden'/);
 assert.match(results,/options!=='hidden'/);assert.match(results,/disabled=\{options==='disabled'\}/);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/lella-shimmer\{animation:none/);
 assert.doesNotMatch(thread,/AITextLoading/);
});
