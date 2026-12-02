import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';

function fixture(){
 let finishShot,shotStarted;
 const started=new Promise(resolve=>shotStarted=resolve);
 let clicks=0;
 const session={id:'lanes',provider:'openbot',manual:true,awaitingLogin:true,controlRevision:1};
 const page={viewportSize:()=>({width:1280,height:800}),url:()=> 'https://example.com',mouse:{click:async()=>clicks++},screenshot:async()=>{shotStarted();return new Promise(resolve=>finishShot=()=>resolve(Buffer.from('frame')));}};
 const load=moduleLoader({
  [path.resolve('lib/browser-session.ts')]:{ownedBrowserSession:()=>session},
  [path.resolve('lib/browser-active-page.ts')]:{activeBrowserPage:()=>page},
  [path.resolve('lib/browser-document.ts')]:{isBrowserPdf:async()=>false},
 });
 return {session,started,finish:()=>finishShot(),clicks:()=>clicks,call:body=>load('lib/browser-interaction.ts').browserInteraction('owner',{liveUrl:'fixture',...body})};
}

test('a slow screenshot does not hold up manual input',async()=>{
 const f=fixture();const frame=f.call({action:'frame'});await f.started;
 const start=performance.now();const input=f.call({action:'input',kind:'click',x:30,y:30,controlRevision:1});
 // A deliberately stalled capture should not prevent a click from dispatching.
 await Promise.race([input,new Promise(r=>setTimeout(r,120))]);
 const beforeRelease=f.clicks();f.finish();await Promise.all([frame,input]);
 assert.equal(beforeRelease,1,'Input was blocked behind screenshot capture');
 console.log(JSON.stringify({manualInputMs:Math.round(performance.now()-start)}));
});

test('input from an earlier takeover cannot execute in a newer one',async()=>{
 const f=fixture();f.session.controlRevision=3;
 await assert.rejects(f.call({action:'input',kind:'click',x:30,y:30,controlRevision:1}),/controllo|aggiorna/i);
 assert.equal(f.clicks(),0);
});

test('a client cannot omit the revision to bypass stale-input protection',async()=>{
 const f=fixture();
 await assert.rejects(f.call({action:'input',kind:'click',x:30,y:30}),/controllo|aggiorna/i);
 assert.equal(f.clicks(),0);
});

test('a captured frame is discarded if ownership changes during capture',async()=>{
 const f=fixture();const frame=f.call({action:'frame'});await f.started;
 f.session.manual=false;f.session.controlRevision++;
 const rejected=assert.rejects(frame,/controllo|aggiorna/i);f.finish();await rejected;
});

test('concurrent viewers share one capture',async()=>{
 const f=fixture();const first=f.call({action:'frame'});await f.started;
 const second=f.call({action:'frame'});f.finish();
 const [a,b]=await Promise.all([first,second]);assert.equal(a,b);
 assert.equal(a.controlRevision,1);assert.equal(a.manual,true);
});

test('paused and busy state cannot be bypassed with a matching revision',async()=>{
 const f=fixture();f.session.workerBusy=true;
 await assert.rejects(f.call({action:'input',kind:'click',x:30,y:30,controlRevision:1}),/manuale/i);
 f.session.workerBusy=false;f.session.manual=false;
 await assert.rejects(f.call({action:'input',kind:'click',x:30,y:30,controlRevision:1}),/manuale/i);
 assert.equal(f.clicks(),0);
});
