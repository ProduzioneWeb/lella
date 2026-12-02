import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {moduleLoader} from './server-module-loader.mjs';
const {trackCheckoutNavigation,recoverCookieCheckout,isCookieCheckoutFailure}=moduleLoader()('lib/browser-checkout-recovery.ts');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext();trackCheckoutNavigation(context);
 const error='Il pagamento non è andato a buon fine. È necessario abilitare i cookie di terze parti.';
 let posts=0;
 await context.route('https://example.com/**',route=>{
  if(route.request().method()==='POST')posts++;
  return route.fulfill({contentType:'text/html; charset=utf-8',body:route.request().url().endsWith('/cart')?'<h1>Carrello</h1><form method="post" action="/failed"><button>Checkout</button></form>':error});
 });
 const page=await context.newPage();await page.goto('https://example.com/cart');
 await page.getByRole('button').click();assert.equal(posts,1);
 assert.ok(isCookieCheckoutFailure(await page.locator('body').innerText()));
 assert.equal(await recoverCookieCheckout(page),true);
 assert.equal(page.url(),'https://example.com/cart');assert.equal(posts,1);
 const popupPromise=context.waitForEvent('page');await page.evaluate(()=>window.open('/failed'));const popup=await popupPromise;await popup.waitForLoadState();
 assert.equal(await recoverCookieCheckout(popup),true);assert.ok(popup.isClosed());assert.equal(page.url(),'https://example.com/cart');
 const isolated=await context.newPage();await isolated.goto('https://example.com/failed');assert.equal(await recoverCookieCheckout(isolated),false);
 assert.equal(isCookieCheckoutFailure('Pagamento confermato. Cookie di terze parti.'),false);
 console.log('PASS popup and same-tab recovery return to cart; no POST replay; isolated failure remains blocked.');
}finally{await browser.close();}
