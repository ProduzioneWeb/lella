import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {moduleLoader} from './server-module-loader.mjs';
const {marketingCapabilities}=moduleLoader()('lib/marketing-capabilities.ts');
test('every landing task scenario has an implementation and verification inventory entry',()=>{
 const source=readFileSync('components/task-carousel.tsx','utf8').split('function TaskPreview')[0];
 const claims=[...source.matchAll(/title:"([^"]+)"/g)].map(match=>match[1]);assert.equal(claims.length,14);
 for(const claim of claims)assert.ok(marketingCapabilities.some(item=>item.claim===claim),'Missing landing promise: '+claim);
 assert.equal(new Set(marketingCapabilities.map(item=>item.id)).size,marketingCapabilities.length);
 for(const item of marketingCapabilities){assert.ok(item.evidence);assert.ok(item.remaining);}
});
