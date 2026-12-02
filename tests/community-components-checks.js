async (page) => {
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:3000/?version=community-components');
 await page.evaluate(()=>document.fonts.ready);
 const result={};
 for(const width of [1440,360]) {
  await page.setViewportSize({width,height:1000});
  const faq=page.locator('.standalone-faq');
  await faq.scrollIntoViewIfNeeded();
  await page.locator('#faq-question-0').click();
  await page.screenshot({path:`output/playwright/community-faq-${width}.png`});
  result[`overflow${width}`]=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  await page.locator('#faq-question-0').click();
  const group=page.getByRole('group',{name:'Categorie delle attività'});
  await group.getByRole('button',{name:'Business',exact:true}).click();
  result[`business${width}`]=await group.getByRole('button',{name:'Business',exact:true}).getAttribute('aria-pressed');
  await group.scrollIntoViewIfNeeded();
  await page.screenshot({path:`output/playwright/community-segment-${width}.png`});
 }
 await page.locator('#faq-question-1').focus();
 await page.keyboard.press('Enter');
 result.keyboardFAQ=await page.locator('#faq-answer-1').isVisible();
 await page.locator('#faq-question-2').click();
 result.singleOpen=await page.locator('.faq-item [role=region]:visible').count();
 await page.emulateMedia({reducedMotion:'reduce'});
 result.reduced=await page.locator('.segment-indicator').first().evaluate(e=>getComputedStyle(e).transitionDuration);
 await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
 result.axe=await page.evaluate(async()=> (await window.axe.run(document.querySelector('.standalone-faq'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>v.id));
 result.errors=errors;
 if (!result.overflow1440 || !result.overflow360 || result.business1440!=="true" || result.business360!=="true" || !result.keyboardFAQ || result.singleOpen!==1 || result.reduced!=="0s" || result.axe.length || result.errors.length) throw new Error(JSON.stringify(result));
 return result;
}
