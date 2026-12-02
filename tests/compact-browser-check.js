async(page)=>{
 await page.unrouteAll();await page.setViewportSize({width:1440,height:1000});await page.goto('http://127.0.0.1:3000/app');
 if(await page.getByRole('button',{name:'Avvia browser',exact:true}).count())throw new Error('Manual launcher remains');
 if(await page.locator('.aw-auto-browser').count())throw new Error('Browser should be hidden');
 await page.route('**/browser-fixture*',r=>r.fulfill({contentType:'text/html',body:'<html><body style="font-family:Arial;padding:24px;background:#f5f6fa"><h2>Portale ufficiale</h2><p>Anteprima di test del browser.</p></body></html>'}));
 await page.route('**/api/chat',r=>r.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'browser',liveUrl:'http://127.0.0.1:3000/browser-fixture'})+'\n'+JSON.stringify({type:'final',text:'Ho aperto il portale.',parts:[]})+'\n'}));
 await page.getByLabel('Messaggio a Lella').fill('Apri il portale');await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();await page.getByTitle('Browser di Lella').waitFor();
 const box=await page.locator('.aw-browser-square').boundingBox();if(!box||Math.abs(box.width-box.height)>1||box.width>360)throw new Error('Preview is not compact/square');
 await page.screenshot({path:'output/playwright/compact-browser-desktop.png'});
 await page.getByRole('button',{name:'Espandi browser'}).click();await page.locator('dialog[open]').waitFor();await page.keyboard.press('Escape');if(await page.locator('dialog[open]').count())throw new Error('Escape failed');
 await page.setViewportSize({width:360,height:800});await page.getByRole('button',{name:'Chat',exact:true}).click();await page.screenshot({path:'output/playwright/compact-browser-mobile.png'});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Mobile overflow');
 return {hiddenUntilNeeded:true,automaticPreview:true,square:box.width,expandAndEscape:true,mobileOverflow:false};
}
