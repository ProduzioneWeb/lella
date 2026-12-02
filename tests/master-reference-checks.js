async(page)=>{
 const checks=[];const assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 await page.setViewportSize({width:770,height:900});await page.goto('http://127.0.0.1:3000/?reference=true');await page.emulateMedia({reducedMotion:'reduce'});
 const loaded=async()=>page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});}));});await loaded();
 const targets=[['.hero-band',0],['.problem-section',353],['.task-band',553],['.four-steps',808],['.reference-demo',962],['.passport-section',1160]];
 for(const [selector,y] of targets){const box=await page.locator(selector).boundingBox();assert(Math.abs(box.y-y)<=3,`Master section alignment: ${selector}`);}
 await page.screenshot({path:'output/playwright/master-final-770.png',fullPage:true});
 await page.getByRole('button',{name:'Apri Burocrazia',exact:true}).click();assert(await page.getByRole('dialog').filter({visible:true}).isVisible(),'Capability opens dialog');await page.keyboard.press('Escape');
 await page.getByRole('group',{name:'Categorie delle attività',exact:true}).getByRole('button',{name:'Business',exact:true}).click();await page.getByRole('button',{name:'Apri Ricerca di mercato',exact:true}).click();await page.getByRole('button',{name:'Apri la demo interattiva',exact:true}).click();assert(await page.getByRole('button',{name:'Dettagli Forma Studio',exact:true}).isVisible(),'Business capability opens correct demo');
 await page.goto('http://127.0.0.1:3000/');await page.getByRole('button',{name:'Prova il concept vocale',exact:true}).click();await page.getByRole('button',{name:'Continua',exact:true}).click();await page.getByRole('button',{name:'Vedi esempio',exact:true}).click();assert(await page.getByRole('button',{name:'Ricomincia',exact:true}).isVisible(),'Watch concept completes interaction');
 await page.locator('.faq-item button').first().click();assert(await page.locator('.faq-item button').first().getAttribute('aria-expanded')==='true','FAQ expands');
 assert(await page.locator('#waitlist-email').isDisabled(),'Waitlist remains disabled');
 for(const width of [375,600,770,1024,1440]){await page.setViewportSize({width,height:1000});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`No horizontal overflow: ${width}`);}
 await page.setViewportSize({width:1440,height:1000});await page.goto('http://127.0.0.1:3000/');await loaded();const hero=await page.locator('.hero-band').boundingBox();assert(Math.abs(hero.height-1000)<3,'Default desktop hero fills screen');await page.screenshot({path:'output/playwright/master-desktop.png'});await page.locator('.task-band').screenshot({path:'output/playwright/master-carousel-desktop.png'});
 await page.getByRole('button',{name:'Altre attività',exact:true}).click();assert(await page.locator('.task-track').evaluate(e=>e.scrollLeft)>0,'Carousel next works');
 await page.setViewportSize({width:375,height:844});await page.goto('http://127.0.0.1:3000/');await loaded();await page.screenshot({path:'output/playwright/master-mobile.png',fullPage:true});await page.getByRole('button',{name:'Altre attività',exact:true}).click();assert(await page.locator('.task-track').evaluate(e=>e.scrollLeft)>0,'Mobile carousel next works');return{checks};
}
