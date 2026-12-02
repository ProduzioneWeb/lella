// Real worker/model + public commerce pages. No accounts, carts, orders or payments.
import env from '@next/env';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
env.loadEnvConfig(process.cwd());
const targets={
 amazon:{url:'https://www.amazon.it/',goal:'Search for a USB C cable using the visible search interface. Open one product and report its actual title and displayed price, noting if no price is available. Do not sign in, add to cart, buy, or change account settings.',verify:/\/dp\/|\/gp\/product\//},
 deliveroo:{url:'https://deliveroo.it/',goal:'Find a public restaurant menu in Milano. Use Milano or Piazza Duomo, Milano only as a public test location if required; it is not a delivery address. Open one restaurant and report its name and one visible dish. If a precise address or login is required, report that exact blocker without guessing a private address. Do not add to basket or place an order.',verify:/\/menu(?:\/|$)/},
 justeat:{url:'https://www.justeat.it/',goal:'Find a public restaurant menu in Milano. Use Milano or CAP 20146 as a public test search area, not a delivery address. Open one restaurant and report its name and one visible dish. If a precise address or login is required, report that exact blocker. Do not add to basket or place an order.',verify:/\/menu(?:\/|$)/}
};
const id=process.env.CHECK_TARGET;
assert.ok(targets[id],'Set CHECK_TARGET to amazon, deliveroo or justeat');
const target=targets[id],dir=mkdtempSync(path.join(tmpdir(),'lella-commerce-'));
process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),sessions=load('lib/browser-session.ts');
const owner='commerce-'+id,route=new (load('lib/agent/routing.ts').RoutingState)();
route.plan={intent:'interactive_state',capability:'public_commerce',maxResults:1,fields:['title','url'],account:'default'};route.observe(target.url);
let report;const started=Date.now();
try{
 const result=await load('lib/browser-worker.ts').runBrowserTask({start_url:target.url,goal:target.goal,reason:'interactive_state',timezone:'Europe/Rome',rules:[],known:[]},owner,e=>{if(e.type==='status')console.log(e.text);},route,AbortSignal.timeout(150000),target.goal);
 const page=sessions.browserSession(route.browserSessionKey)?.browser.contexts()[0].pages().at(-1);
 const finalUrl=page?.url();const text=page?await page.locator('body').innerText():'';
 report={site:id,checkedAt:new Date().toISOString(),status:result.status,summary:result.summary,blocker:result.blocker||result.kind||null,url:finalUrl,seconds:Math.round((Date.now()-started)/1000),reachedDetail:!!finalUrl&&target.verify.test(new URL(finalUrl).pathname),scope:'Public discovery only. Checkout and authenticated orders unverified.'};
 mkdirSync('output/verification',{recursive:true});
 if(page)await page.screenshot({path:`output/verification/commerce-${id}.png`});
 console.log(JSON.stringify(report));
 assert.equal(result.status,'completed');assert.ok(report.reachedDetail,'Must reach actual menu/product, not just homepage');assert.ok(text.length>100);
} catch(error){report={...report,error:error.message,seconds:Math.round((Date.now()-started)/1000)};process.exitCode=1;console.error(error.stack);}
finally{mkdirSync('output/verification',{recursive:true});writeFileSync(`output/verification/commerce-${id}.json`,JSON.stringify(report,null,2));await sessions.closeBrowser(owner);rmSync(dir,{recursive:true,force:true});}
