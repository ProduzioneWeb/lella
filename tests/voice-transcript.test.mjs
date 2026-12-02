import test from 'node:test';
import assert from 'node:assert/strict';
import {moduleLoader} from './server-module-loader.mjs';
const {VoiceTranscript}=moduleLoader()('lib/voice-transcript.ts');
test('voice delegation consumes only its transcript and deduplicates events',()=>{const t=new VoiceTranscript();t.add({event_id:'a',delta:'Cerca ',end_ms:100});t.add({event_id:'a',delta:'Cerca ',end_ms:100});t.add({event_id:'b',delta:'PosteID',end_ms:200});t.add({event_id:'c',delta:'Poi altro',end_ms:400});assert.equal(t.take(250),'Cerca PosteID');assert.equal(t.take(250),'');assert.equal(t.take(500),'Poi altro');});
test('missing transcript does not invent a task',()=>{const t=new VoiceTranscript();assert.equal(t.take(100),'');t.add({event_id:'a',delta:'Richiesta',end_ms:90});assert.equal(t.take(100),'Richiesta');});
