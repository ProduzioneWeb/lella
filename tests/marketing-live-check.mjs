import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {mkdirSync,writeFileSync} from 'node:fs';
const base='http://127.0.0.1:3000';const results=[];
const cases=[
 {id:'email-draft',prompt:'Prepara soltanto una bozza email a Marco: proponi una riunione il 12 novembre 2026 alle 15:00 per discutere il progetto. Non inviarla.',type:'template'},
 {id:'weekly-planning',prompt:'Organizza un piano semplice per lunedì 26 ottobre 2026: lavoro sul progetto dalle 9 alle 11, spesa alle 18, allenamento alle 19. Non creare eventi esterni.'},
 {id:'report-file',prompt:'Crea un file CSV scaricabile per questi risultati: Gennaio 10 vendite, Febbraio 15 vendite, Marzo 20 vendite. Colonne Mese,Vendite. Usa solo questi dati.',type:'files'},
 {id:'proposal',prompt:'Prepara una breve bozza di proposta commerciale per un sito vetrina: obiettivo presentare lo studio, fasi analisi/design/sviluppo, prossimo passo incontro iniziale. Non inventare prezzi o tempi e non inviarla.'}
];
for(const item of cases.filter(item=>!process.env.CASE||item.id===process.env.CASE)){try{
 const session=await fetch(base+'/api/chat/session',{method:'POST',headers:{Origin:base}});const cookie=session.headers.get('set-cookie').split(';')[0];const requestId=randomUUID();
 const response=await fetch(base+'/api/chat',{method:'POST',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({requestId,conversationId:randomUUID(),messages:[{role:'user',content:item.prompt}]}),signal:AbortSignal.timeout(180000)});
 const body=await response.json();assert.equal(response.status,200,JSON.stringify(body));assert.ok(body.response?.sends?.length);const cards=body.response.sends.flatMap(s=>s.cards||[]);if(item.type)assert.ok(cards.some(c=>c.type===item.type),`Missing ${item.type} deliverable`);
 for(const card of cards.filter(c=>c.type==='files'))for(const file of card.items){const url=new URL(file.url,base);assert.equal(url.origin,base);const download=await fetch(url,{headers:{Cookie:cookie}});assert.equal(download.status,200);const content=await download.text();for(const [month,value] of [['Gennaio','10'],['Febbraio','15'],['Marzo','20']])assert.match(content,new RegExp(month+'"?[,;]\\s*"?'+value+'(?:"|\\s|$)'));assert.match(content,/Mese.*Vendite/);const unauthorized=await fetch(url);assert.notEqual(unauthorized.status,200);}
 results.push({id:item.id,status:'passed',scope:item.type==='files'?'real chat API → model → owner-scoped downloadable artifact':'real chat API → model → structured response; no external action'});console.log('PASS',item.id);
 }catch(error){results.push({id:item.id,status:'failed',error:error.message});console.log('FAIL',item.id,error.message);process.exitCode=1;}}
mkdirSync('output/verification',{recursive:true});writeFileSync('output/verification/marketing-live'+(process.env.CASE?'-'+process.env.CASE:'')+'.json',JSON.stringify({checkedAt:new Date().toISOString(),results},null,2));
