import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
function fixture(reconnected=false){
 const events=[];let fail=false;
 const session={id:'drag-session',provider:'openbot',manual:true,awaitingLogin:true};
 const page={viewportSize:()=>reconnected?null:({width:1280,height:800}),evaluate:async()=>({width:1280,height:800}),mouse:{move:async(x,y,options)=>{events.push(['move',x,y]);if(options&&fail)throw Error('disconnected');},click:async(x,y)=>events.push(['click',x,y]),wheel:async(x,y)=>events.push(['wheel',x,y]),down:async()=>events.push(['down']),up:async()=>events.push(['up'])}};
 const interact=moduleLoader({
  [path.resolve('lib/browser-session.ts')]:{ownedBrowserSession:owner=>owner==='owner'?session:undefined},
  [path.resolve('lib/browser-active-page.ts')]:{activeBrowserPage:()=>page},
 })('lib/browser-interaction.ts').browserInteraction;
 return {session,events,setFail:()=>{fail=true;},call:(extra={},owner='owner')=>interact(owner,{action:'input',liveUrl:'view',kind:'drag',x:100,y:100,toX:100,toY:300,...extra})};
}
test('drag validates both endpoints and requires owner-controlled paused session',async()=>{
 const f=fixture();await assert.rejects(f.call({},'other'),/Sessione scaduta/);
 for(const extra of [{toX:1280},{toY:-1},{x:NaN},{toY:'300'}])await assert.rejects(f.call(extra),/Posizione/);
 f.session.manual=false;await assert.rejects(f.call(),/controllo manuale/);assert.deepEqual(f.events,[]);
});
test('drag releases mouse even when movement fails',async()=>{
 const f=fixture();await f.call();assert.deepEqual(f.events,[['move',100,100],['down'],['move',100,300],['up']]);
 f.setFail();await assert.rejects(f.call(),/disconnected/);assert.deepEqual(f.events.at(-1),['up']);
});

test('reconnected browser uses live viewport for click, wheel and drag without resetting the page',async()=>{
 const f=fixture(true);
 await f.call({kind:'click',x:500,y:700});
 await f.call({kind:'scroll',x:500,y:700,delta:400});
 await f.call();
 assert.deepEqual(f.events,[['click',500,700],['move',500,700],['wheel',0,400],['move',100,100],['down'],['move',100,300],['up']]);
 await assert.rejects(f.call({kind:'click',x:1280}),/Posizione/);
});
