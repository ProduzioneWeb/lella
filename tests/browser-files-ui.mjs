import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createServer,request as proxyRequest} from 'node:http';
import {chromium} from 'playwright-core';
// Isolated browser context: all app APIs are fixtures, no production owner cookie.
const upstream=process.env.LELLA_TEST_URL||'http://127.0.0.1:3000';
const content='BT /F1 18 Tf 40 220 Td (Documento di prova) Tj 0 -30 Td /F1 11 Tf (Non valido per pagamento) Tj ET';
const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',`<< /Length ${content.length} >>\nstream\n${content}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
const parts=['%PDF-1.4\n'],offsets=[];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(parts.join('')));parts.push(`${i+1} 0 obj\n${objects[i]}\nendobj\n`);}const xref=Buffer.byteLength(parts.join(''));parts.push(`xref\n0 6\n0000000000 65535 f \n${offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);const pdf=Buffer.from(parts.join(''));
const out='output/playwright/f24';mkdirSync(out,{recursive:true});writeFileSync(out+'/documento-prova.pdf',pdf);
// Native browser downloads bypass request interception, so serve synthetic bytes
// from a separate local fixture endpoint. The protected real route has unit tests.
const files=createServer((req,res)=>{const url=new URL(req.url,'http://fixture');if(url.pathname!=='/api/attachments'){if(url.pathname.startsWith('/api/')){res.writeHead(404);res.end();return;}const proxy=proxyRequest(new URL(req.url,upstream),{headers:{host:new URL(upstream).host}},response=>{const headers={...response.headers};delete headers['set-cookie'];res.writeHead(response.statusCode,headers);response.pipe(res);});proxy.on('error',()=>{res.writeHead(502);res.end();});proxy.end();return;}res.writeHead(200,{'content-type':'application/pdf','content-disposition':(url.searchParams.has('inline')?'inline':'attachment')+'; filename="Documento-di-prova.pdf"'});res.end(pdf);});
await new Promise(resolve=>files.listen(0,'127.0.0.1',resolve));const fileOrigin=`http://127.0.0.1:${files.address().port}`,origin=fileOrigin;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await context.route('**/api/**',async route=>{
  const request=route.request(),url=new URL(request.url()); 
  if(url.pathname==='/api/chat'&&request.method()==='POST'){
   const input=request.postDataJSON();
   const file={name:'Documento-di-prova.pdf',mime:'application/pdf',size:pdf.length,source:'https://portale.example'};
   return route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'final',response:{sends:[{id:input.requestId+':0',type:'answer',answersTo:[input.requestId],text:'Anteprima di prova: il documento qui sotto è sintetico.',cards:[{type:'files',title:'Documenti recuperati',items:[{label:file.name,url:fileOrigin+'/api/attachments?id=fixture',file}]}]}]}})+'\n'});
  }
  if(url.pathname==='/api/attachments')return route.fulfill({contentType:'application/pdf',headers:{'content-disposition':(url.searchParams.has('inline')?'inline':'attachment')+'; filename="Documento-di-prova.pdf"'},body:pdf});
  return route.fulfill({contentType:'application/json',body:JSON.stringify({messages:[],threads:[],jobs:[],files:[],projects:[],items:[],connected:[],activities:[],tasks:[],actions:[],sessions:[],accounts:[],logins:[],payments:[],approvals:[],vault:[]})});
 });
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message);});page.on('requestfailed',r=>console.log('FAILED',r.url(),r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});
 await page.goto(origin+'/app',{waitUntil:'domcontentloaded',timeout:120000});
 await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Mostra il documento di prova');
 await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();
 await page.locator('.lr-preview-card').waitFor();await page.locator('.lr-preview-pdf canvas:not([hidden])').waitFor({timeout:60000});
 for(const [name,width,height] of [['desktop',1440,1000],['tablet',768,1024],['mobile',360,800]]){
  await page.setViewportSize({width,height});await page.locator('.lr-preview-card').scrollIntoViewIfNeeded();
  await page.screenshot({path:`${out}/${name}.png`});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+' overflow');
  for(const link of await page.locator('.lr-preview-actions a').all()){const box=await link.boundingBox();assert.ok(box.height>=44,name+' touch target');assert.ok(box.x>=0&&box.x+box.width<=width,name+' clipped action');}
 }
 await page.getByRole('link',{name:'Scarica Documento-di-prova.pdf'}).focus();
 const downloaded=page.waitForEvent('download');await page.keyboard.press('Enter');const file=await downloaded;
 assert.equal(file.suggestedFilename(),'Documento-di-prova.pdf');assert.deepEqual(readFileSync(await file.path()),pdf);
 const opened=context.waitForEvent('page');await page.getByRole('link',{name:'Apri PDF: Documento-di-prova.pdf'}).click();const preview=await opened;await preview.waitForLoadState('domcontentloaded');assert.match(preview.url(),/inline=1/);
 assert.deepEqual(errors,[]);await context.close();console.log('PASS: responsive file card, keyboard download, exact PDF bytes, inline preview; fixture only.');
}finally{await browser.close();await new Promise(resolve=>files.close(resolve));}
