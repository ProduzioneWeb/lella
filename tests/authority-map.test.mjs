import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleLoader} from './server-module-loader.mjs';
const {loadPlaybooks}=moduleLoader()('lib/agent/playbooks/index.ts');
test('unresearched government services get official discovery without a false SOP',()=>{
 for(const q of ['INPS assegno unico','ISEE DSU','TARI Milano','permesso di soggiorno','concorso pubblico']){
 const books=loadPlaybooks(q);assert.ok(books.some(b=>b.id==='official-procedure-discovery'),q);
 assert.ok(!books.some(b=>b.id==='sop-naspi'));
 }
});
test('local catalog scope remains explicit and unrelated requests stay clean',()=>{
 const guide=loadPlaybooks('TARI Milano').find(b=>b.id==='official-procedure-discovery');
 assert.match(guide.steps.join(' '),/Milan only/);
 assert.match(guide.steps.join(' '),/not a fully researched SOP/);
 assert.ok(!loadPlaybooks('write a poem').some(b=>b.id==='official-procedure-discovery'));
});
