async(page)=>{
 const checks=[];const assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 await page.setViewportSize({width:1440,height:1000});await page.goto('http://127.0.0.1:3000/');await page.emulateMedia({reducedMotion:'reduce'});
 const hero=await page.locator('.hero-band').boundingBox();assert(Math.abs(hero.y+hero.height-1000)<3,'Hero fills first screen below header');
 await page.getByRole('button',{name:'Altre attività',exact:true}).click();assert(await page.locator('.task-track').evaluate(e=>e.scrollLeft)>0,'Carousel advances');await page.getByRole('button',{name:'Attività precedenti',exact:true}).click();assert(await page.locator('.task-track').evaluate(e=>e.scrollLeft)<10,'Carousel returns');
 await page.getByRole('button',{name:'Apri Burocrazia',exact:true}).click();assert(await page.getByRole('dialog').filter({visible:true}).isVisible(),'Task card opens details');await page.keyboard.press('Escape');
 await page.getByRole('group',{name:'Categorie delle attività',exact:true}).getByRole('button',{name:'Business',exact:true}).click();assert(await page.getByRole('button',{name:'Apri Ricerca di mercato',exact:true}).isVisible(),'Business switches cards');await page.getByRole('button',{name:'Apri Ricerca di mercato',exact:true}).click();await page.getByRole('button',{name:'Apri la demo interattiva',exact:true}).click();assert(await page.getByRole('button',{name:'Dettagli Forma Studio',exact:true}).isVisible(),'Business card opens Business demo');
 await page.reload();await page.screenshot({path:'output/playwright/expanded-hero.png'});await page.locator('.task-band').screenshot({path:'output/playwright/expanded-tasks.png'});
 for(const width of [375,768,1440]){await page.setViewportSize({width,height:1000});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`No overflow at ${width}`);}
 await page.setViewportSize({width:375,height:844});await page.getByRole('button',{name:'Altre attività',exact:true}).click();assert(await page.locator('.task-track').evaluate(e=>e.scrollLeft)>0,'Mobile carousel advances');return{checks};
}
