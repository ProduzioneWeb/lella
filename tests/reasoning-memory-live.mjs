// Opt-in: isolated test owner, removes its durable-memory fixture afterwards.
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
const base='http://127.0.0.1:3000';const session=await fetch(base+'/api/chat/session',{method:'POST',headers:{Origin:base}});const cookie=session.headers.get('set-cookie').split(';')[0],owner=cookie.slice(cookie.indexOf('=')+1);
const path=join(process.cwd(),'.local','agent-memory',createHash('sha256').update(owner).digest('hex')+'.json');
try{const requestId=randomUUID();const content='Per gli hotel a Roma con Sara per lavoro preferisco camere silenziose. Ricordalo per questa situazione.';
const response=await fetch(base+'/api/chat',{method:'POST',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({requestId,conversationId:randomUUID(),messages:[{role:'user',content}]})});const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));
const facts=JSON.parse(readFileSync(path,'utf8'));assert.ok(facts.some(f=>f.quote.includes('camere silenziose')&&f.scope.place==='Roma'&&f.scope.person==='Sara'));console.log('Live memory: durable user quote saved with place/person scope.');
}finally{rmSync(path,{force:true});}
