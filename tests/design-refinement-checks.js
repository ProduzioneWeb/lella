async(page)=>{
 const checks=[];const assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const width of [1440,768,360]){
  await page.setViewportSize({width,height:900});await page.goto('http://127.0.0.1:3000/?version=taste-refined');
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});}));});
  await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`No overflow ${width}`);
  for(const [name,selector] of [['hero','.hero-band'],['cards','.task-band'],['worlds','.marketing-worlds'],['passport','.passport-section'],['faq','.standalone-faq']]) await page.locator(selector).screenshot({path:`output/playwright/refined-${width}-${name}.png`});
  assert(await page.locator('.fan-slot[data-active="true"] .task-card').evaluate(e=>e.getBoundingClientRect().width)>=230,`Readable carousel width ${width}`);
 }
 await page.getByRole('button',{name:'Altre attività',exact:true}).click();assert((await page.locator('.fan-status').innerText()).includes('Viaggi'),'Carousel advances');
 await page.getByRole('group',{name:'Categorie delle attività',exact:true}).getByRole('button',{name:'Business',exact:true}).click();await page.getByRole('button',{name:'Mostra attività 1: Ricerca di mercato',exact:true}).click();await page.getByRole('button',{name:'Apri Ricerca di mercato',exact:true}).click();assert(await page.getByRole('dialog').filter({visible:true}).isVisible(),'Business card opens');await page.keyboard.press('Escape');
 await page.locator('#passport-office').selectOption('Roma');await page.locator('#passport-date').selectOption({value:'20 maggio'});await page.getByRole('button',{name:'Conferma nella demo',exact:true}).click();assert((await page.locator('.passport-confirmation').innerText()).includes('Appuntamento simulato'),'Passport confirmation works');
 await page.locator('.faq-item button').first().click();assert(await page.locator('.faq-item button').first().getAttribute('aria-expanded')==='true','FAQ works');assert(await page.locator('#waitlist-email').isDisabled(),'Waitlist stays closed');
 await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});const axe=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 return{checks,axe};
}
