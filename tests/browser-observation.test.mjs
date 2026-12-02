import test from 'node:test';import assert from 'node:assert/strict';import {moduleLoader} from './server-module-loader.mjs';
const load=moduleLoader(),{browserPageText,browserObservationSignature}=load('lib/browser-observation.ts'),{RoutingState}=load('lib/agent/routing.ts');
const frame=text=>({locator:()=>({innerText:async()=>text})});
test('nested portal text is observed even when the outer page never changes',async()=>{
 const page={frames:()=>[frame('INPS navigation'),frame('Dati del modello F24'),frame('Scarica documento originale')]};
 const text=await browserPageText(page);assert.match(text,/INPS navigation/);assert.match(text,/Dati del modello F24/);assert.match(text,/Scarica documento originale/);
 const bounded=await browserPageText({frames:()=>[frame('a'.repeat(30000)),frame('b'.repeat(30000))]});assert.ok(bounded.length<18100);assert.ok(bounded.includes('b'.repeat(100)));
});
test('changing frame controls advance the observation; regenerated IDs do not',()=>{
 const page={url:'https://portal.example/',text:'Unchanged outer shell',interactive:[{id:'a',label:'Posizione',expanded:false}]};
 const first=browserObservationSignature(page,[]);page.interactive[0].id='b';assert.equal(browserObservationSignature(page,[]),first);
 const routing=new RoutingState();routing.outcome('portal',first);routing.outcome('portal',first);
 page.interactive[0].expanded=true;routing.outcome('portal',browserObservationSignature(page,[]));
 page.interactive=[{id:'c',label:'F24.pdf',href:'https://portal.example/download'}];routing.outcome('portal',browserObservationSignature(page,[]));assert.equal(routing.stopped,false);
 const same=new RoutingState();same.outcome('portal',first);same.outcome('portal',first);assert.throws(()=>same.outcome('portal',first),/same page state/);
});
test('distinct saved PDFs count as progress on a stationary document list, duplicates do not',()=>{
 const routing=new RoutingState(),page={url:'https://portal.example/',text:'F24 list'};
 for(const id of ['file1','file2','file3','file4']){routing.browserDownloads.add(id);routing.outcome('portal',browserObservationSignature(page,[],routing.browserDownloads));}
 assert.equal(routing.stopped,false);routing.browserDownloads.add('file4');const same=browserObservationSignature(page,[],routing.browserDownloads);routing.outcome('portal',same);assert.throws(()=>routing.outcome('portal',same),/same page state/);
});

test('document action guard separates identical PDF icons and counts saved files as progress',()=>{
 const {browserActionSignature}=load('lib/browser-observation.ts');
 const page={url:'https://portal.example',text:'F24 list'},controls=[{id:'first',label:'PDF',href:'https://portal.example/one',context:'First installment'},{id:'second',label:'PDF',href:'https://portal.example/two',context:'Second installment'}];
 const first=browserActionSignature({action:'download',element:'first'},page,controls);
 assert.notEqual(first,browserActionSignature({action:'download',element:'second'},page,controls));
 assert.equal(first,browserActionSignature({action:'download',element:'fresh',summary:'Retry'},page,[{...controls[0],id:'fresh'}]));
 assert.notEqual(first,browserActionSignature({action:'download',element:'first'},page,controls,['saved-pdf']));
 assert.equal(browserActionSignature({action:'download',element:'first'},page,controls,['a','b']),browserActionSignature({action:'download',element:'first'},page,controls,['b','a']));
});
