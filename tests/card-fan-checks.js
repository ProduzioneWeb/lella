async(page)=>{
 const checks=[];const assert=(value,name)=>{if(!value)throw Error(name);checks.push(name)};
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const width of [1440,768,360]){
  await page.setViewportSize({width,height:900});await page.goto('http://127.0.0.1:3000/?version=card-fan');await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});}));});
  await page.locator('#funzionalita').screenshot({path:`output/playwright/card-fan-${width}.png`});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`No page overflow ${width}`);
  assert(await page.locator('.fan-slot[data-active="true"]').count()===1,`One active card ${width}`);
 }
 const status=page.locator('.fan-status');
 await page.getByRole('button',{name:'Altre attività',exact:true}).click();assert((await status.innerText()).includes('Viaggi'),'Next selects Viaggi');
 await page.getByRole('button',{name:'Attività precedenti',exact:true}).click();assert((await status.innerText()).includes('Prenotazioni'),'Previous selects Prenotazioni');
 await page.getByRole('button',{name:'Mostra attività 1: Burocrazia',exact:true}).click();await page.getByRole('button',{name:'Attività precedenti',exact:true}).click();assert((await status.innerText()).includes('Email'),'Navigation wraps');
 await page.getByRole('button',{name:'Altre attività',exact:true}).focus();await page.keyboard.press('Home');assert((await status.innerText()).includes('Burocrazia'),'Keyboard Home');await page.keyboard.press('ArrowRight');assert((await status.innerText()).includes('Vendi quello'),'Keyboard right');
 await page.getByRole('button',{name:'Apri Vendi quello che non usi',exact:true}).click();assert(await page.getByRole('dialog').filter({visible:true}).isVisible(),'Active card opens details');await page.keyboard.press('Escape');
 await page.getByRole('group',{name:'Categorie delle attività',exact:true}).getByRole('button',{name:'Business',exact:true}).click();assert((await status.innerText()).includes('Proposte'),'Business switches data');await page.getByRole('button',{name:'Mostra attività 1: Ricerca di mercato',exact:true}).click();await page.getByRole('button',{name:'Apri Ricerca di mercato',exact:true}).click();await page.getByRole('button',{name:'Apri la demo interattiva',exact:true}).click();assert(await page.getByRole('button',{name:'Dettagli Forma Studio',exact:true}).isVisible(),'Business handoff preserved');
 assert(await page.locator('#waitlist-email').isDisabled(),'Waitlist closed');
 await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});const axe=await page.evaluate(async()=>{const r=await window.axe.run(document.querySelector('#funzionalita'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));});return{checks,axe};
}
