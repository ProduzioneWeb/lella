async(page)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:3000/?version=sunset-hero');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.sunset-hero img')].map(i=>i.decode().catch(()=>{})));});
 const results={};
 for(const width of [1536,1440,360]){
  await page.setViewportSize({width,height:1024});await page.evaluate(()=>scrollTo(0,0));
  await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll(".sunset-hero img")].map(i=>i.decode().catch(()=>{})));});
  await page.screenshot({path:`output/playwright/sunset-hero-${width}.png`,fullPage:false});
  results[`overflow${width}`]=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 }
 await page.getByRole('button',{name:'Apri Rinnovo passaporto',exact:true}).click();
 results.dialog=await page.getByRole('dialog').filter({visible:true}).count();
 await page.keyboard.press('Escape');
 await page.locator('.workspace-composer').click();
 results.demo=await page.locator('#interactive-demo').isVisible();
 results.cta=await page.locator('.sunset-primary').getAttribute('href');
 await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
 results.axe=await page.evaluate(async()=>(await window.axe.run(document.querySelector('.sunset-hero'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
 results.errors=errors;
 if(!results.overflow1440||!results.overflow360||results.dialog!==1||!results.demo||results.cta!=='#waitlist'||results.axe.length||errors.length)throw new Error(JSON.stringify(results));
 return results;
}
