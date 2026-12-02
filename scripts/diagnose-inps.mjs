import {moduleLoader} from '../tests/server-module-loader.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
const dir=mkdtempSync(path.join(tmpdir(),'inps-diagnostic-'));process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),s=load('lib/browser-session.ts');let token;
try {({token}=await s.createBrowser(undefined,{owner:'inps-diagnostic',site:'www.inps.it'}));const p=s.browserSession(token).browser.contexts()[0].pages()[0];
p.on('requestfailed',r=>console.log('FAILED',r.url().split('?')[0],r.failure()?.errorText));
p.on('response',r=>{if(r.request().isNavigationRequest())console.log('NAV',r.status(),r.url().split('?')[0]);});
await p.goto('https://www.inps.it/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);
console.log('ACCESS',await p.getByRole('link',{name:/Accedi/}).evaluateAll(ns=>ns.map(n=>({text:n.textContent,href:n.getAttribute('href')}))));
const reject=p.getByRole('button',{name:'Rifiuta i cookie non tecnici',exact:true});if(await reject.count())await reject.click();
await p.getByRole('link',{name:/Accedi/}).first().click();await p.waitForTimeout(5000);console.log('FINAL',p.url().split('?')[0],(await p.locator('body').innerText()).slice(0,1800));
}finally{if(token)await s.closeBrowser(token);rmSync(dir,{recursive:true,force:true});}
