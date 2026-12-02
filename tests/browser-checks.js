async (page) => {
  const checks=[]; const accessibility=[]; const errors=[]; const apiRequests=[];
  page.on('pageerror', error=>errors.push(error.message));
  page.on('request', request=>{if(request.url().includes('/api/'))apiRequests.push(request.url());});
  const assert=(condition,label)=>{if(!condition)throw new Error(label);checks.push(label);};
  const home='http://127.0.0.1:3000';
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(home);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:'Guarda la demo',exact:true}).click();
  const app=await page.locator('.product-demo').boundingBox();
  assert(app.y + await page.evaluate(()=>scrollY)>900 && app.height<=640,'Demo is a compact section below the marketing introduction');
  assert(await page.locator('.marketing-worlds,.watch-band,.marketing-memory,.marketing-trust').count()===4,'Full marketing narrative restored');
  await page.locator('#demo-section').scrollIntoViewIfNeeded();

  await page.getByRole('button',{name:'Dettagli Hotel Artemide',exact:true}).click();
  assert(await page.getByRole('dialog').isVisible(),'Hotel detail opens');
  await page.keyboard.press('Escape');
  assert(!(await page.getByRole('dialog').isVisible()),'Escape closes detail');
  assert(await page.getByRole('button',{name:'Dettagli Hotel Artemide',exact:true}).evaluate(el=>el===document.activeElement),'Dialog restores focus');
  await page.getByRole('button',{name:'Confronta le opzioni',exact:true}).click();
  assert(await page.getByRole('dialog').locator('tbody tr').count()===3,'Comparison includes three hotels');
  await page.getByRole('button',{name:'Conferma scelta nella demo',exact:true}).click();
  assert(await page.locator('.choice-confirmation').isVisible(),'Demo confirmation appears without booking');

  const composer=page.getByRole('textbox',{name:'Scrivi una richiesta nella demo',exact:true});
  await composer.fill('Organizza la settimana'); await composer.press('Enter');
  assert(await page.locator('.agenda-entry').count()===3,'Typed request switches to weekly planning');
  await composer.fill('Una richiesta non prevista'); await composer.press('Enter');
  assert(await page.locator('.composer-notice').textContent().then(t=>t.includes('quattro esempi')),'Unsupported request explains demo boundaries');
  await composer.fill('');

  await page.getByRole('group',{name:'Scegli il tuo spazio',exact:true}).getByRole('button',{name:'Business',exact:true}).click();
  assert(await page.getByRole('button',{name:'Dettagli Forma Studio',exact:true}).isVisible(),'Business switches tasks and results');
  await composer.fill('Prepara una proposta'); await composer.press('Enter');
  await page.getByRole('button',{name:'Leggi la bozza',exact:true}).click();
  assert(await page.getByRole('dialog').locator('.proposal-document').isVisible(),'Proposal draft is readable');
  await page.getByRole('button',{name:'Chiudi dettagli',exact:true}).click();

  await page.getByRole('tab',{name:'Memoria',exact:true}).click();
  await page.getByRole('button',{name:'Cancella i dati di esempio',exact:true}).click();
  assert(await page.locator('.memory-empty').isVisible(),'Demo memory can be cleared');
  await page.getByRole('button',{name:'Ripristina l’esempio',exact:true}).click();
  assert(await page.locator('.memory-list').isVisible(),'Demo memory can be restored');
  await page.getByRole('tab',{name:'Memoria',exact:true}).focus(); await page.keyboard.press('ArrowLeft');
  assert(await page.getByRole('tab',{name:'Attività',exact:true}).getAttribute('aria-selected')==='true','Tabs support keyboard navigation');
  await page.locator('.activity-table').getByRole('button',{name:/Confronta tre fornitori/}).click();
  assert(await page.getByRole('tab',{name:'Chat',exact:true}).getAttribute('aria-selected')==='true','Activity opens its conversation');

  const search=page.getByRole('textbox',{name:'Cerca nelle attività demo',exact:true});
  await search.fill('xyz');
  assert(await page.locator('.search-empty').isVisible(),'Activity search shows an empty state');
  await page.getByRole('button',{name:'Mostra tutte',exact:true}).click();
  assert(await page.locator('.task-list>button').count()===2,'Clear search restores tasks');
  await page.getByRole('button',{name:'Riproduci i passaggi',exact:true}).click();
  await page.getByRole('button',{name:'Pausa',exact:true}).click();
  assert(await page.getByRole('button',{name:'Riproduci i passaggi',exact:true}).isVisible(),'Playback can pause');
  await page.getByRole('button',{name:'Riproduci i passaggi',exact:true}).click();
  await page.getByRole('button',{name:'Dettagli Forma Studio',exact:true}).waitFor({state:'visible',timeout:7000});
  assert(await page.getByRole('button',{name:'Dettagli Forma Studio',exact:true}).isVisible(),'Playback reaches results');

  for(const theme of ['dark','light']){
    await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;localStorage.setItem('lella-theme-v2',theme);},theme);
    await page.reload();
    await page.getByRole('button',{name:'Guarda la demo',exact:true}).click();
    assert(await page.evaluate(()=>document.documentElement.dataset.theme)===theme,`${theme}: theme persists`);
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:1000});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${theme}: no page overflow at ${width}px`);
    }
    await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:1000});
      const violations=await page.evaluate(async()=> (await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})));
      accessibility.push({theme,width,violations});
      await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();window.scrollTo({top:0,behavior:'instant'});});
      await page.screenshot({path:`output/playwright/product-${theme}-${width}.png`,fullPage:true});
    }
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Apri elenco attività',exact:true}).click();
  assert(await page.getByRole('textbox',{name:'Cerca nelle attività demo',exact:true}).isVisible(),'Mobile task panel opens');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Apri elenco attività');
  assert(await page.getByRole('button',{name:'Apri elenco attività',exact:true}).evaluate(el=>el===document.activeElement),'Mobile Escape restores focus');
  await page.getByRole('button',{name:'Apri elenco attività',exact:true}).click();
  await page.getByRole('button',{name:'Organizza la settimana Impegni e tempo per te',exact:true}).click();
  assert(await page.locator('.agenda-entry').count()===3,'Mobile task selection works');
  assert(await page.getByRole('button',{name:'Apri elenco attività',exact:true}).getAttribute('aria-expanded')==='false','Mobile selection closes panel');
  await page.getByRole('button',{name:'Prova il concept vocale',exact:true}).click();
  assert(await page.locator('.watch-case>strong').textContent()==='Sto ascoltando…','Watch concept advances without recording audio');
  await page.locator('.watch-case').getByRole('button',{name:'Continua',exact:true}).click();
  assert(await page.locator('.watch-case>strong').textContent()==='Ho capito!','Watch concept follows the request');
  await page.getByRole('button',{name:'Quanto costerà?',exact:true}).click();
  assert(await page.getByRole('region',{name:'Quanto costerà?',exact:true}).isVisible(),'FAQ opens');
  assert(await page.getByRole('textbox',{name:'La tua email',exact:true}).isDisabled(),'Waitlist remains disabled');
  assert(await page.getByRole('button',{name:'Le iscrizioni apriranno presto',exact:true}).isDisabled(),'No waitlist submissions before configuration');
  assert(apiRequests.length===0,'Demo makes no API requests');
  assert(errors.length===0,'No runtime page errors');
  await page.getByRole('link',{name:'Privacy',exact:true}).click();
  assert(await page.getByRole('heading',{name:'Privacy, con chiarezza.',exact:true}).isVisible(),'Privacy remains accessible');
  return {checks,accessibility,errors};
}
