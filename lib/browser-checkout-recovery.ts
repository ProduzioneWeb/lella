import type {BrowserContext,Page} from 'playwright-core';

const documents=new WeakMap<Page,string[]>();
export function trackCheckoutNavigation(context:BrowserContext){
 const watch=(page:Page)=>{
  if(documents.has(page))return;
  documents.set(page,[]);
  page.on('response',response=>{
   const request=response.request();
   if(!request.isNavigationRequest()||request.method()!=='GET'||response.status()>=400||request.frame()!==page.mainFrame()||!response.url().startsWith('https://'))return;
   const history=documents.get(page)!;
   if(history.at(-1)!==response.url())history.push(response.url());
   if(history.length>12)history.shift();
  });
 };
 context.pages().forEach(watch);context.on('page',watch);
}

/** This is a pre-checkout failure, not evidence that a charge should be retried. */
export function isCookieCheckoutFailure(text:string){
 return /(?:pagamento non è andato a buon fine|payment (?:has )?failed)/i.test(text)
  && /(?:cookie di terze parti|third.party cookies)/i.test(text);
}

/** Return to the originating merchant without replaying POSTs or payment clicks. */
export async function recoverCookieCheckout(page:Page){
 const opener=await page.opener();
 if(opener&&!opener.isClosed()&&opener.url().startsWith('https://')){
  await page.close();
  await opener.bringToFront();
  return true;
 }
 // A normal GET navigation avoids replaying the checkout's POST body.
 const previous=(documents.get(page)||[]).filter(url=>url!==page.url()).at(-1);
 if(!previous)return false;
 await page.goto(previous,{waitUntil:'domcontentloaded',timeout:20000});
 return !isCookieCheckoutFailure(await page.locator('body').innerText());
}

/** Inspect locally; never send paused form contents or field values to the model. */
export async function pausedCheckoutFailed(page:Page){
 for(const frame of page.frames()){
  const text=await frame.locator('body').innerText({timeout:1500}).catch(()=>'');
  if(isCookieCheckoutFailure(text))return true;
 }
 return false;
}
