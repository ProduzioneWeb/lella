// No model calls or real account operations. Uses an isolated test computer.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {moduleLoader} from '../tests/server-module-loader.mjs';
process.loadEnvFile('.env.local');
process.env.LELLA_BROWSER_PROVIDER='openbot';
const load=moduleLoader();
const {createBrowser,browserSession,readBrowser,closeBrowser}=load('lib/browser-session.ts');
const {browserInteraction}=load('lib/browser-interaction.ts');
const {connectComputer,stopComputer,computerId}=load('lib/openbot/client.ts');
const owner='openbot-verification-'+randomUUID();let token=randomUUID();const id=computerId(owner,token);
try{
 const result=await createBrowser(token,{owner,site:'example.com'});token=result.token;
 const session=browserSession(token);assert.equal(id,session.id);const page=session.browser.contexts()[0].pages()[0];
 // Resumption requires an actual HTTP(S) document, not the initial blank tab.
 await page.route('https://example.com/**',route=>route.fulfill({contentType:'text/html',body:'<h1>Lella fixture</h1>'}));
 await page.goto('https://example.com/lella-fixture');
 await page.setContent('<h1>Lella controlled fixture</h1><input aria-label="Fixture"><button>Continue</button>');
 await session.browser.contexts()[0].addCookies([{name:'lella_fixture',value:'retained',domain:'example.com',path:'/',expires:Math.floor(Date.now()/1000)+3600}]);
 if(process.env.LELLA_AGENT_DESKTOP==='1'){
  const {desktopSelect}=load('lib/openbot/desktop.ts');
  await page.setContent('<h1>Lella controlled fixture</h1><select aria-label="City"><option>Rome</option><option>Milan</option></select>');
  await desktopSelect(session,page,page.locator('select'),'Milan');
  assert.equal(await page.locator('select').inputValue(),'Milan');
  assert.equal(await page.locator('select').getAttribute('aria-label'),'City');
  session.manual=true;await assert.rejects(desktopSelect(session,page,page.locator('select'),'Rome'));session.manual=false;
  console.log('PASS: Lella desktop adapter selects and verifies, restores labels, and refuses during takeover.');
 }
 const second=await connectComputer(id);
 assert.match(await second.contexts()[0].pages()[0].textContent('h1'),/controlled fixture/);await second.close();
 await browserInteraction(owner,{liveUrl:result.liveUrl,action:'take-control'});
 await assert.rejects(readBrowser(token),/Action required/);
 const frame=await browserInteraction(owner,{liveUrl:result.liveUrl,action:'frame'});assert.ok(frame.image.startsWith('data:image/jpeg'));
 await browserInteraction(owner,{liveUrl:result.liveUrl,action:'resume'});assert.equal(session.manual,false);assert.equal(session.awaitingLogin,false);
 await closeBrowser(token);token=undefined;
 const restarted=await connectComputer(id);assert.ok((await restarted.contexts()[0].cookies()).some(c=>c.name==='lella_fixture'&&c.value==='retained'));await restarted.close();
 console.log('PASS: real CDP connection, same-page reconnection, compact preview, takeover gate, resumption, persistent cookie after stop/start. No model calls.');
}finally{if(token)await closeBrowser(token).catch(()=>{});if(id)await stopComputer(id).catch(()=>{});}
