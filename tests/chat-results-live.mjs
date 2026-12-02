// Opt-in: makes two short real model requests using the server's configured account.
import assert from 'node:assert/strict';
const base='http://127.0.0.1:3000';
const session=await fetch(base+'/api/chat/session',{method:'POST',headers:{Origin:base}});
const cookie=session.headers.get('set-cookie').split(';')[0];
async function ask(requestId,messages,contextIds=[]){const r=await fetch(base+'/api/chat',{method:'POST',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({requestId,messages,contextIds})});const b=await r.json();assert.equal(r.status,200,JSON.stringify(b));assert.ok(b.response?.sends.length);assert.ok(!('notes' in b.response));for(const s of b.response.sends)assert.ok(s.text.split(/\s+/).length<=50);return b;}
const first=await ask('result-live-template',[{role:'user',content:'Scrivi una breve email a Marco per spostare la riunione di domani alle 15. Non inviarla.'}]);
assert.equal(first.response.sends[0].cards[0].type,'template');
console.log('Live template: typed card, short bubble, hidden notes withheld.');

const file=await ask('result-live-artifact',[{role:'user',content:'Crea un file CSV scaricabile con colonne Voce,Importo e due righe: Hotel,189 e Treno,40. Usa soltanto questi dati.'}]);
const card=file.response.sends.flatMap(s=>s.cards).find(c=>c.type==='files');assert.ok(card,'Missing file card');
const download=await fetch(card.items[0].url,{headers:{Cookie:cookie}});assert.equal(download.status,200);const content=await download.text();assert.ok(content.includes('189'));assert.ok(content.includes('40'));assert.ok(download.headers.get('content-disposition').includes('attachment'));
const denied=await fetch(card.items[0].url);assert.equal(denied.status,404);
console.log('Live CSV: actual downloadable content, owner access enforced.');
