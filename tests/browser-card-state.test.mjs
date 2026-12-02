import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleLoader} from './server-module-loader.mjs';
const {upsertBrowserCard}=moduleLoader()('lib/browser-card-state.ts');
test('browser card survives chat turns, handoffs and session URL changes',()=>{
 let cards=upsertBrowserCard([],'turn1',{taskId:'task1',liveUrl:'https://browser/session1'});
 cards=upsertBrowserCard(cards,'turn2',{taskId:'task1',liveUrl:'https://browser/session1',actionRequired:true,paymentRequired:true});
 cards=upsertBrowserCard(cards,'turn3',{taskId:'task1',liveUrl:'https://browser/session2',actionRequired:false});
 assert.equal(cards.length,1);assert.equal(cards[0].ownerId,'turn1');assert.equal(cards[0].requestId,'turn3');assert.equal(cards[0].live,'https://browser/session2');assert.equal(cards[0].paymentRequired,undefined);
});
test('legacy session events merge; independent tasks remain separate',()=>{
 let cards=upsertBrowserCard([],'turn1',{liveUrl:'https://browser/1'});
 cards=upsertBrowserCard(cards,'turn2',{taskId:'task1',liveUrl:'https://browser/1'});
 cards=upsertBrowserCard(cards,'turn3',{taskId:'task2',liveUrl:'https://browser/2'});
 assert.equal(cards.length,2);assert.equal(cards[0].ownerId,'turn1');assert.equal(cards[1].ownerId,'turn3');
 assert.deepEqual(upsertBrowserCard(cards,'turn4',{}),cards);
});
