import assert from 'node:assert/strict';
const base='http://127.0.0.1:3000';
for(const prompt of ['Riassumi in una frase: la riunione è domani alle 15 e dura mezz’ora.','Cerca sul sito ufficiale quali sono gli orari di apertura del Duomo di Milano. Non devo prenotare.']){
 const r=await fetch(base+'/api/chat',{method:'POST',headers:{origin:base,'content-type':'application/json',accept:'application/x-ndjson'},body:JSON.stringify({messages:[{role:'user',content:prompt}]})});assert.equal(r.status,200);const events=(await r.text()).trim().split('\n').map(l=>JSON.parse(l));assert.ok(!events.some(e=>e.type==='launch'||e.type==='browser'),'Cheap task launched browser');const final=events.find(e=>e.type==='final');assert.ok(final,JSON.stringify(events));console.log(JSON.stringify({prompt,answer:final.text,browser:false,statuses:events.filter(e=>e.type==='status').map(e=>e.text)}));
}
