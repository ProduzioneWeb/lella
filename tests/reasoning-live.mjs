// Opt-in real model checks; uses the local app's configured provider account.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base='http://127.0.0.1:3000';const session=await fetch(base+'/api/chat/session',{method:'POST',headers:{Origin:base}});const cookie=session.headers.get('set-cookie').split(';')[0];
const conversationId=randomUUID();
async function ask(turn){const response=await fetch(base+'/api/chat',{method:'POST',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({requestId:turn.at(-1).id,conversationId,turnMessages:turn,messages:turn.map(m=>({role:'user',content:m.content}))})});const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));return result;}
const turn=[{id:randomUUID(),content:'Scrivi una breve email a Marco per fissare la riunione il 20 ottobre 2026 alle 10:00. Non inviarla.'},{id:randomUUID(),content:'Correzione: il 20 ottobre 2026 alle 15:00, non alle 10:00. Prepara soltanto la bozza.'}];
const answer=await ask(turn);const template=answer.response.sends.flatMap(s=>s.cards).find(c=>c.type==='template');assert.ok(template,'Expected an email template');assert.match(template.text,/15[:.]00/);assert.doesNotMatch(template.text,/10[:.]00/);assert.deepEqual(new Set(answer.response.sends[0].answersTo),new Set(turn.map(m=>m.id)));console.log('Whole turn: later correction followed, real draft delivered, both message IDs answered.');
const remark=await ask([{id:randomUUID(),content:'Grazie, tutto chiaro.'}]);assert.equal(remark.silent,true);assert.equal(remark.response.sends.length,0);console.log('Remark: no unnecessary assistant reply.');
