async (page) => {
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto('http://127.0.0.1:3000/?version=phone-scroll');
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});}));});
 const results={};
 const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
 for(const width of [1440,360]) {
  await page.setViewportSize({width,height:900});
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';const el=document.querySelector('.phone-scroll-hero');scrollTo(0,el.getBoundingClientRect().top+scrollY);});await settle();
  results[`initial${width}`]=await page.locator('.phone-scroll-device').evaluate(e=>e.style.transform);
  await page.locator('.phone-scroll-hero').screenshot({path:`output/playwright/phone-scroll-${width}.png`});
  await page.evaluate(()=>{const el=document.querySelector('.phone-scroll-hero');scrollTo(0,el.getBoundingClientRect().top+scrollY+el.clientHeight-innerHeight);});await settle();
  results[`final${width}`]=await page.locator('.phone-scroll-device').evaluate(e=>e.style.transform);
  results[`overflow${width}`]=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 }
 await page.locator('.phone-flight-results button').first().click();
 results.demo=await page.locator('#interactive-demo').isVisible();
 await page.locator('.phone-composer').focus();
 results.focusStill=await page.locator('.phone-scroll-hero').getAttribute('data-still');
 await page.locator('.phone-composer').evaluate(e=>e.blur());
 await page.emulateMedia({reducedMotion:'reduce'});await settle();
 results.reduced=await page.locator('.phone-scroll-device').evaluate(e=>getComputedStyle(e).transform);
 await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
 results.axe=await page.evaluate(async()=>(await window.axe.run(document.querySelector('.phone-scroll-hero'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
 results.errors=errors;
 if(!results.demo||results.focusStill!=='true'||results.reduced!=='none'||!results.overflow360||!results.overflow1440||results.initial1440===results.final1440||results.axe.length||errors.length)throw new Error(JSON.stringify(results));
 return results;
}
