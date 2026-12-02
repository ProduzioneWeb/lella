import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createServer,request as proxyRequest} from 'node:http';
import {chromium} from 'playwright-core';
// Isolated browser context: all app APIs are fixtures, no production owner cookie.
const upstream=process.env.LELLA_TEST_URL||'http://127.0.0.1:3000';
const content='BT /F1 18 Tf 40 220 Td (Documento di prova) Tj 0 -30 Td /F1 11 Tf (Non valido per pagamento) Tj ET';
const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',`<< /Length ${content.length} >>\nstream\n${content}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
const parts=['%PDF-1.4\n'],offsets=[];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(parts.join('')));parts.push(`${i+1} 0 obj\n${objects[i]}\nendobj\n`);}const xref=Buffer.byteLength(parts.join(''));parts.push(`xref\n0 6\n0000000000 65535 f \n${offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);const pdf=Buffer.from(parts.join(''));
const out='output/playwright/preview-stacks';mkdirSync(out,{recursive:true});writeFileSync(out+'/documento-prova.pdf',pdf);
// Native browser downloads bypass request interception, so serve synthetic bytes
// from a separate local fixture endpoint. The protected real route has unit tests.
const files=createServer((req,res)=>{const url=new URL(req.url,'http://fixture');if(url.pathname!=='/api/attachments'){if(url.pathname.startsWith('/api/')){res.writeHead(404);res.end();return;}const proxy=proxyRequest(new URL(req.url,upstream),{headers:{host:new URL(upstream).host}},response=>{const headers={...response.headers};delete headers['set-cookie'];res.writeHead(response.statusCode,headers);response.pipe(res);});proxy.on('error',()=>{res.writeHead(502);res.end();});proxy.end();return;}res.writeHead(200,{'content-type':'application/pdf','content-disposition':(url.searchParams.has('inline')?'inline':'attachment')+'; filename="Documento-di-prova.pdf"'});res.end(pdf);});
await new Promise(resolve=>files.listen(0,'127.0.0.1',resolve));const fileOrigin=`http://127.0.0.1:${files.address().port}`,origin=fileOrigin;
let failedPreviews=false;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
 await context.route('**/api/**',async route=>{
  const request=route.request(),url=new URL(request.url()); 
  if(url.pathname==='/api/chat'&&request.method()==='POST'){
   const input=request.postDataJSON();
   const file={name:'Documento-di-prova.pdf',mime:'application/pdf',size:pdf.length,source:'https://portale.example'};
   return route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'final',response:{sends:[{id:input.requestId+':0',type:'answer',answersTo:[input.requestId],text:'Anteprima di prova: il documento qui sotto è sintetico.',cards:[{type:'links',title:'Link di prova',items:[{label:'Archivio dei documenti · esempio',url:'https://portal.example/archive'},{label:'Come leggere il documento · esempio',url:'https://portal.example/guide'}]},{type:'files',title:'Documenti recuperati',items:[{label:file.name,url:fileOrigin+'/api/attachments?id=fixture',file},{label:'Secondo-documento-di-prova.pdf',url:fileOrigin+'/api/attachments?id=second',file:{...file,name:'Secondo-documento-di-prova.pdf'}}]}]}]}})+'\n'});
  }
  if(url.pathname==='/api/link-preview')return route.fulfill({contentType:'application/json',body:JSON.stringify(failedPreviews?{}:{image:'https://preview.example/'+(url.searchParams.get('url')?.endsWith('guide')?'guide':'archive')+'.svg'})});
  if(url.pathname==='/api/attachments')return route.fulfill({contentType:'application/pdf',headers:{'content-disposition':(url.searchParams.has('inline')?'inline':'attachment')+'; filename="Documento-di-prova.pdf"'},body:failedPreviews?Buffer.from('Not a valid PDF'):pdf});
  return route.fulfill({contentType:'application/json',body:JSON.stringify({messages:[],threads:[],jobs:[],files:[],projects:[],items:[],connected:[],activities:[],tasks:[],actions:[],sessions:[],accounts:[],logins:[],payments:[],approvals:[],vault:[]})});
 });
 await context.route('https://preview.example/**',route=>route.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="#f5f3ef"/><text x="42" y="68" font-family="sans-serif" font-size="18" fill="#6e637e">PORTALE DI PROVA</text><text x="42" y="148" font-family="sans-serif" font-size="42" fill="#25222c">${route.request().url().includes('guide')?'Leggere un documento':'Il tuo archivio.'}</text><text x="42" y="194" font-family="sans-serif" font-size="20" fill="#6e637e">Anteprima dimostrativa</text><rect x="42" y="258" width="350" height="10" rx="5" fill="#d2c9e1"/><rect x="42" y="286" width="260" height="10" rx="5" fill="#d2c9e1"/></svg>`}));
 await context.route('https://portal.example/**',route=>route.fulfill({contentType:'text/html',body:'Pagina di prova'}));
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message);});page.on('requestfailed',r=>console.log('FAILED',r.url(),r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});
 await page.goto(origin+'/app',{waitUntil:'domcontentloaded',timeout:120000});
 await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Mostra il documento di prova');
 await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();
 const documents=page.locator('.aw-result-files'),links=page.locator('.aw-result-links');
 await documents.locator('canvas:not([hidden])').first().waitFor({timeout:60000});
 for(const [name,width,height] of [['desktop',1440,1000],['tablet',768,1024],['mobile',360,800]]){
  await page.setViewportSize({width,height});
  for(const [kind,group] of [['links',links],['documents',documents]]){
   await group.scrollIntoViewIfNeeded();await page.screenshot({path:`${out}/${name}-${kind}.png`});if(width===1440)await group.screenshot({path:`${out}/${kind}-cards.png`});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+' overflow');
   const anchor=group.locator('.lr-resource-open').first();
   assert.ok(await group.locator('.lr-resource-open').first().getAttribute('aria-describedby'));
   for(const action of await group.locator('.lr-preview-actions a').all()){const box=await action.boundingBox();assert.ok(box.height>=44,'document action touch target');}
   if(kind==='documents'){for(const row of await group.locator('.lr-preview-actions').all()){const rects=await row.locator('a').evaluateAll(nodes=>nodes.map(n=>n.offsetTop));assert.equal(rects[0],rects[1],'document actions remain on one row');}assert.equal(await group.locator('.lr-document-primary').count(),2);await group.locator('.lr-preview-stack').focus();assert.ok(await group.locator('.lr-preview-stack').evaluate(n=>n===document.activeElement));}

   assert.equal(await anchor.evaluate(n=>getComputedStyle(n).position),'relative');
   assert.equal(await anchor.evaluate(n=>getComputedStyle(n).display),'block');
   assert.ok(await anchor.evaluate(n=>n.getBoundingClientRect().height>200),'cover and caption remain in layout');
   if(width===360){const bounds=await group.locator('.lr-preview-card').evaluateAll(nodes=>nodes.map(n=>({x:n.getBoundingClientRect().x,y:n.getBoundingClientRect().y,width:n.getBoundingClientRect().width})));assert.equal(bounds[0].y,bounds[1].y,'mobile cards aligned upright');assert.ok(bounds[1].x>=bounds[0].x+bounds[0].width,'mobile cards do not overlap');}

  }
 }
 const navigation=documents.getByRole('group',{name:'Naviga i documenti'});
 await navigation.getByRole('status').getByText('1 di 2',{exact:true}).waitFor();
 assert.ok(await navigation.getByRole('button',{name:'Documento precedente'}).isDisabled());
 await navigation.getByRole('button',{name:'Documento successivo'}).click();
 await navigation.getByRole('status').getByText('2 di 2',{exact:true}).waitFor();
 assert.ok(await navigation.getByRole('button',{name:'Documento successivo'}).isDisabled());
 await navigation.getByRole('button',{name:'Documento precedente'}).click();
 const rail=documents.locator('.lr-preview-stack');await rail.focus();await page.keyboard.press('End');
 await navigation.getByRole('status').getByText('2 di 2',{exact:true}).waitFor();
 await page.keyboard.press('Home');await navigation.getByRole('status').getByText('1 di 2',{exact:true}).waitFor();
 await page.keyboard.press('ArrowRight');await navigation.getByRole('status').getByText('2 di 2',{exact:true}).waitFor();
 await page.keyboard.press('ArrowLeft');await navigation.getByRole('status').getByText('1 di 2',{exact:true}).waitFor();
 await documents.locator('.lr-preview-stack').hover();await page.mouse.wheel(320,0);
 await page.waitForFunction(()=>document.querySelector('.aw-result-files .lr-preview-stack').scrollLeft>0);await navigation.getByRole('status').getByText('2 di 2',{exact:true}).waitFor();await page.screenshot({path:out+'/mobile-document-navigation.png'});
 await page.getByRole('link',{name:'Scarica Secondo-documento-di-prova.pdf',exact:true}).focus();
 await navigation.getByRole('status').getByText('2 di 2',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Scarica Secondo-documento-di-prova.pdf');
 await page.setViewportSize({width:640,height:900});await documents.scrollIntoViewIfNeeded();
 await rail.focus();await page.keyboard.press('Home');await navigation.getByRole('status').getByText('1 di 2',{exact:true}).waitFor();
 await navigation.getByRole('button',{name:'Documento successivo'}).click();await page.waitForTimeout(200);
 await navigation.getByRole('status').getByText('2 di 2',{exact:true}).waitFor();assert.ok(await navigation.getByRole('button',{name:'Documento successivo'}).isDisabled());
 await page.screenshot({path:out+'/wide-mobile-documents.png'});
 await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});
 for(const card of await documents.locator('.lr-preview-card').all())assert.equal(await card.evaluate(n=>getComputedStyle(n).transform),'none');
 await page.emulateMedia({reducedMotion:'no-preference'});
 const second=documents.locator('.lr-preview-card').nth(1);await second.locator('.lr-resource-open').focus();assert.equal(await second.evaluate(n=>getComputedStyle(n).zIndex),'3');assert.equal(await second.evaluate(n=>getComputedStyle(n).transform),'none');
 for(const card of await documents.locator('.lr-preview-card').all()){
  await card.locator('.lr-resource-open').focus();await card.hover();
  for(const action of await documents.locator('.lr-preview-actions a').all()){await action.scrollIntoViewIfNeeded();const hit=await action.evaluate(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {ok:n.contains(hit),action:n.textContent,hit:hit?.outerHTML.slice(0,240),rect:{x:r.x,y:r.y}};});assert.ok(hit.ok,JSON.stringify(hit));}
 }
 await page.evaluate(()=>document.querySelector('.lella-app').setAttribute('data-theme','light'));await documents.scrollIntoViewIfNeeded();await page.screenshot({path:out+'/light-documents.png'});
 await page.evaluate(()=>document.querySelector('.lella-app').setAttribute('data-theme','dark'));
 await page.getByRole('link',{name:'Scarica Documento-di-prova.pdf'}).focus();
 const downloaded=page.waitForEvent('download');await page.keyboard.press('Enter');const file=await downloaded;
 assert.equal(file.suggestedFilename(),'Documento-di-prova.pdf');assert.deepEqual(readFileSync(await file.path()),pdf);
 const opened=context.waitForEvent('page');await page.getByRole('link',{name:'Apri PDF: Documento-di-prova.pdf'}).click();const preview=await opened;await preview.waitForLoadState('domcontentloaded');assert.match(preview.url(),/inline=1/);
 const linkOpened=context.waitForEvent('page');await page.getByRole('link',{name:'Apri Archivio dei documenti · esempio',exact:true}).click();const linkPage=await linkOpened;await linkPage.waitForLoadState('domcontentloaded');assert.equal(linkPage.url(),'https://portal.example/archive');await linkPage.close();
 failedPreviews=true;const fallback=await context.newPage();await fallback.goto(origin+'/app',{waitUntil:'domcontentloaded'});await fallback.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Prova anteprime non disponibili');await fallback.getByRole('button',{name:'Invia messaggio',exact:true}).click();await fallback.getByText('Anteprima non disponibile',{exact:true}).first().waitFor({timeout:60000});assert.equal(await fallback.locator('.aw-result-links img').count(),0);assert.equal(await fallback.locator('.aw-result-files .lr-preview-actions a[download]').count(),2);await fallback.close();
 assert.deepEqual(errors,[]);await context.close();console.log('PASS: mobile counter, previous/next boundaries, Home/End/arrows, native scroll position, focus position; preview pairs desktop/tablet/mobile; actual PDF canvases; website image previews; native horizontal wheel; focused second card; reduced motion; light theme; exact download bytes and inline open. Fixtures only.');
}finally{await browser.close();await new Promise(resolve=>files.close(resolve));}
