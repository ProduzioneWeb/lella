import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {chromium,webkit} from 'playwright-core';
const engine=process.env.LELLA_TEST_UI_ENGINE||'chromium',baseline=process.env.LELLA_UI_BASELINE==='1';
const out=process.cwd()+'/output/playwright/ui-system'+(baseline?'-before':'');mkdirSync(out,{recursive:true});
const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{headless:true}:{channel:'chrome',headless:true});
try{for(const width of [1440,360]){
 const context=await browser.newContext({viewport:{width,height:960}});let projects=[{id:'design-fixture',name:'Trasferimento a Milano · progetto di prova',chats:[{id:'fixture-chat',name:'Documenti da preparare'}]}];
 await context.addInitScript(()=>localStorage.setItem('lella-thread-main',JSON.stringify([{id:'fixture-user',role:'user',content:'Organizza i documenti per il viaggio di prova'},{id:'fixture-answer',role:'assistant',content:'Conversazione dimostrativa per la verifica del design.'}])));
 await context.route('**/api/**',async route=>{const req=route.request(),url=new URL(req.url());
  if(url.pathname==='/api/workspaces'){if(req.method()==='POST')projects=req.postDataJSON().projects;return route.fulfill({json:{projects}});}
  if(url.pathname==='/api/connections')return route.fulfill({json:{connections:[{service:'gmail',configured:false,connected:false},{service:'calendar',configured:false,connected:false}]}});
  if(url.pathname==='/api/attachments')return route.fulfill({json:{files:[{id:'fixture-file',name:'Riepilogo documenti — anteprima.pdf',mime:'application/pdf',size:1024,project:'main'}]}});
  if(url.pathname==='/api/phone-harness/key')return route.fulfill({json:{saved:false}});
  return route.fulfill({json:{messages:[],threads:[],jobs:[],files:[],projects:[],items:[],connected:[],activities:[],tasks:[],actions:[],sessions:[],accounts:[],logins:[],payments:[],approvals:[],vault:[]}});
 });
 const page=await context.newPage(),errors=[],inventory=[];page.on('pageerror',e=>errors.push(e.message));
 async function capture(name){await page.screenshot({path:`${out}/${engine}-${width}-${name}.png`});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' page overflow');inventory.push({name,buttons:await page.locator('button:visible,.aw-result-action:visible').evaluateAll(nodes=>nodes.map(n=>{const s=getComputedStyle(n),r=n.getBoundingClientRect();return {label:n.getAttribute('aria-label')||n.textContent.trim(),width:r.width,height:r.height,radius:s.borderRadius,font:s.fontSize,background:s.backgroundColor};}))});}
 for(const route of ['projects','documents','history','connections']){const title={projects:'Progetti',documents:'Documenti',history:'Cronologia',connections:'Servizi collegati'}[route];if(route==='projects')await page.goto('http://127.0.0.1:3000/app/personal/'+route);else{await page.getByLabel('Apri navigazione Lella',{exact:true}).click();await page.getByRole('navigation',{name:'Navigazione principale'}).getByRole('link',{name:title,exact:true}).click();}await page.getByRole('heading',{name:title,exact:true}).waitFor();if(route==='documents')await page.getByText('Riepilogo documenti — anteprima.pdf',{exact:true}).waitFor();if(route==='connections')await page.getByText('Gmail',{exact:true}).waitFor();await capture(route);
 if(!baseline){const actions=page.locator('.lc-workspace-body:visible .aw-result-action:visible');for(const action of await actions.all()){const bounds=await action.boundingBox();assert.ok(bounds.height>=44,route+' target height');assert.equal(await action.evaluate(n=>getComputedStyle(n).borderRadius),'12px');}}
 if(route==='projects'){await page.getByRole('button',{name:'Nuovo progetto',exact:true}).click();await page.getByRole('button',{name:'Crea progetto',exact:true}).waitFor();assert.ok(await page.getByRole('button',{name:'Crea progetto',exact:true}).isDisabled());await page.getByRole('textbox',{name:'Nome del progetto'}).fill('Una nuova idea');await capture('project-create');await page.getByRole('button',{name:'Annulla',exact:true}).click();}
 if(route==='documents'&&!baseline){
 const danger=page.getByRole('button',{name:'Elimina Riepilogo documenti — anteprima.pdf',exact:true});
 async function tokenMatches(locator,property,token){return locator.evaluate((node,{property,token})=>{const probe=document.createElement('span');probe.style.color=`var(${token})`;node.append(probe);const expected=getComputedStyle(probe).color;probe.remove();return getComputedStyle(node)[property]===expected;},{property,token});}
 assert.ok(await tokenMatches(danger,'color','--lc-danger'),'destructive color');await danger.hover();assert.ok(await tokenMatches(danger,'color','--lc-danger'),'destructive hover color');
 assert.ok(await tokenMatches(page.locator('.lc-upload'),'backgroundColor','--aw-accent'),'upload primary color');
 }
 if(route==='documents'){await page.getByRole('textbox',{name:'Filtra documenti'}).fill('Riepilogo');await page.keyboard.press('Tab');await page.getByRole('button',{name:'Usa in chat',exact:true}).focus();assert.equal(await page.getByRole('button',{name:'Usa in chat',exact:true}).evaluate(n=>getComputedStyle(n).outlineStyle),'solid');}
 }
 await page.getByRole('button',{name:'Profilo e impostazioni',exact:true}).click();await page.getByRole('button',{name:'Preferenze di sistema',exact:true}).waitFor();await capture('settings');await page.getByRole('button',{name:'Preferenze di sistema',exact:true}).click();await page.getByRole('combobox').selectOption('light');if(!baseline){const box=await page.getByRole('combobox').boundingBox();assert.ok(box.height>=44,'select target in both engines');}await capture('preferences-light');await page.getByRole('button',{name:'Chiudi',exact:true}).click();await capture('connections-light');
 assert.deepEqual(errors,[]);writeFileSync(`${out}/${engine}-${width}-inventory.json`,JSON.stringify(inventory,null,2));await context.close();console.log(`PASS ${engine} ${width}: projects, documents, history, connections, creation, keyboard focus, settings, light theme and overflow`);
}}finally{await browser.close();}
