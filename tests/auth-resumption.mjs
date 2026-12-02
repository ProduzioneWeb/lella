// Synthetic login/OTP only: no credentials or external account operations.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync('/tmp/lella-auth-resume-');
process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),s=load('lib/browser-session.ts'),auth=load('lib/browser-auth.ts');
const owner='auth-fixture',key=s.targetSessionKey(owner,'example.com');
try {
 await s.createBrowser(key,{owner,site:'example.com'});
 const session=s.browserSession(key),page=session.browser.contexts()[0].pages()[0];
 session.taskId='same-task';session.awaitingLogin=true;
 await page.route('https://example.com/**',route=>route.fulfill({contentType:'text/html',body:'<h1>Fixture</h1>'}));
 await page.goto('https://example.com/login');
 await page.setContent('<form><input type=email aria-label=Email><input type=password aria-label=Password><input type=password readonly aria-label=Ignored><button>Login</button></form>');
 await page.locator('form').evaluate(form=>{form.onsubmit=e=>{e.preventDefault();form.innerHTML='<label>Inserisci Codice di Conferma ricevuto via SMS<input autocomplete="section-login one-time-code"></label><button>Verify</button>';form.onsubmit=e=>{e.preventDefault();form.outerHTML='<h1>Account verified</h1>';};};});
 const login=await auth.prepareAuth(owner,session.liveUrl);
 assert.deepEqual(login.fields.map(f=>f.kind),['username','password']);
 await assert.rejects(()=>auth.submitAuth('another-owner',login.id,['fixture@example.com','fixture-only']));
 const values=['fixture@example.com','fixture-only'];await auth.submitAuth(owner,login.id,values);
 assert.deepEqual(values,['','']);assert.equal(session.awaitingLogin,false);
 session.awaitingLogin=true;
 const otp=await auth.prepareAuth(owner,session.liveUrl);assert.deepEqual(otp.fields.map(f=>f.kind),['otp']);
 const code=['123456'];const result=await auth.submitAuth(owner,otp.id,code);
 assert.deepEqual(code,['']);assert.equal(result.taskId,'same-task');assert.equal(session.awaitingLogin,false);
 assert.equal(await page.locator('h1').textContent(),'Account verified');
 await assert.rejects(()=>auth.submitAuth(owner,otp.id,['123456']));
 // The Italian label must work even without autocomplete metadata.
 await page.setContent('<form><label>Inserisci Codice di Conferma ricevuto via SMS<input></label><button>Verify</button></form>');session.awaitingLogin=true;
 assert.equal((await auth.prepareAuth(owner,session.liveUrl)).fields[0].kind,'otp');
 console.log('PASS login → OTP → verified destination, same task/session, ownership, value clearing and replay rejection');
} finally {await s.closeBrowser(key);rmSync(dir,{recursive:true,force:true});}
