import assert from 'node:assert/strict';
const base='http://127.0.0.1:3000';let cookie='';const events=[];
try{
 const response=await fetch(base+'/api/chat',{method:'POST',headers:{origin:base,'content-type':'application/json',accept:'application/x-ndjson'},body:JSON.stringify({messages:[{role:'user',content:'Devo richiedere una nuova carta di identità a Milano. Trova e apri il portale ufficiale dove posso accedere alla prenotazione, verifica la pagina reale. Non darmi una lista di istruzioni.'}]})});
 assert.equal(response.status,200);cookie=response.headers.get('set-cookie')?.split(';')[0]||'';
 const reader=response.body.getReader();const decoder=new TextDecoder();let buffer='';
 for(;;){const chunk=await reader.read();if(chunk.done)break;buffer+=decoder.decode(chunk.value,{stream:true});let idx;while((idx=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,idx);buffer=buffer.slice(idx+1);if(!line)continue;const event=JSON.parse(line);events.push(event);if(event.type==='browser')console.log('Live browser attached');else console.log(JSON.stringify(event));}}
 assert.ok(events.some(e=>e.type==='browser'),'Expected a real browser');assert.ok(events.some(e=>e.type==='visited'&&/^https:/.test(e.url)),'Expected actual page inspection');assert.ok(events.some(e=>e.type==='final'),'Expected final answer');assert.ok(!events.some(e=>e.type==='error'),'Unexpected error');
}finally{if(cookie){await fetch(base+'/api/browser',{method:'POST',headers:{origin:base,cookie,'content-type':'application/json'},body:JSON.stringify({action:'stop'})});console.log('Test browser closed');}}
