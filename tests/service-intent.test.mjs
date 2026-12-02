import test from 'node:test';import assert from 'node:assert/strict';import {moduleLoader} from './server-module-loader.mjs';const {documentActionRequested}=moduleLoader()('lib/agent/service-intent.ts');const user=content=>({role:'user',content});
test('explicit document task survives a short location clarification',()=>{assert.equal(documentActionRequested([user("devo chiedere una nuova carta d'identità"),{role:'assistant',content:'Comune?'},user('Milano')]),true);});
test('facts, how-to and revocation do not grant navigation',()=>{for(const text of ['Quanto costa?','Come posso richiedere la carta?','solo informazioni','non procedere'])assert.equal(documentActionRequested([user("devo chiedere una nuova carta d'identità"),user(text)]),false);});
test('unrelated requests do not inherit an old document task',()=>{assert.equal(documentActionRequested([user("devo chiedere una nuova carta d'identità"),user('Milano'),user('Cerca un hotel a Roma per domani')]),false);});
const {loadPlaybooks}=moduleLoader()('lib/agent/playbooks/index.ts');
test('administrative actions span authorities and preserve approval playbooks',()=>{for(const text of ['devo cambiare residenza','voglio richiedere la NASPI','devo presentare il 730','prenota una visita medica','devo rinnovare la patente','voglio richiedere il permesso di soggiorno','presenta la SCIA','voglio iscrivermi al concorso inPA','paga la multa']){assert.equal(documentActionRequested([user(text)]),true,text);const books=loadPlaybooks(text).map(p=>p.id);for(const id of ['bureaucracy','sign-in','verification','payment','outbound'])assert.ok(books.includes(id),text+': '+id);}});
test('facts and unrelated short messages do not inherit action intent',()=>{for(const text of ['Come cambio residenza?','Quanto costa la patente?','non pagare la multa','What documents for residency?'])assert.equal(documentActionRequested([user(text)]),false,text);assert.equal(documentActionRequested([user('devo cambiare residenza'),{role:'assistant',content:'Procedo.'},user('grazie')]),false);assert.equal(documentActionRequested([user('voglio comprare scarpe')]),false);});
test('explicit follow-up continues doctor selection without requiring an assistant question',()=>{const history=[user('devo scegliere il medico di base'),{role:'assistant',content:'Posso aiutarti a scegliere un medico.'}];for(const text of ['ok vai selezionali per me','scegli tu','procedi','riprova'])assert.equal(documentActionRequested([...history,user(text)]),true,text);for(const text of ['grazie','non procedere','quanto costa?'])assert.equal(documentActionRequested([...history,user(text)]),false,text);assert.equal(documentActionRequested([user('continua')]),false);});

const {browserContinuationRequested}=moduleLoader()('lib/agent/service-intent.ts');
test('saved browser continuation is service-independent and does not grant purchase approval',()=>{
 for(const text of [
  'i want to proceed with my amazon order of the books i have in the basket and the bodyweight scale',
  'Please continue with my booking', 'Can you resume the checkout?',
  'vorrei riprendere il mio ordine', 'ok go ahead', 'riprova'
 ]){assert.equal(browserContinuationRequested([user(text)],true),true,text);assert.equal(browserContinuationRequested([user(text)],false),false,text);}
 for(const text of ['Why can’t you resume?', 'How do I proceed?', 'do not proceed', 'non continuare', 'stop', 'grazie', 'Tell me a joke', 'I want to proceed, but not yet'])assert.equal(browserContinuationRequested([user(text)],true),false,text);
});
