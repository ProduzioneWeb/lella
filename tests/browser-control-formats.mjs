import {chromium} from 'playwright-core';import assert from 'node:assert/strict';import {moduleLoader} from './server-module-loader.mjs';
const {observeControls,controlAction}=moduleLoader()('lib/browser-controls.ts');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{const page=await browser.newPage();await page.setContent(`
<label>Operazione<select onchange="document.body.dataset.choice=this.value"><option>Scegli</option><option>Scelta medico</option><option disabled>Non disponibile</option></select></label>
<span id="custom-label">Servizio</span><button type="button" aria-labelledby="custom-label" aria-haspopup="listbox" aria-expanded="false" onclick="this.setAttribute('aria-expanded','true');document.querySelector('#options').hidden=false">Apri</button><div id="options" role="listbox" hidden><div role="option" onclick="document.body.dataset.custom='selected'">Cambio medico</div></div>
<label><input type="checkbox">Preferenza</label><label><input type="radio" name="r">Prima scelta</label>
<details><summary>Altri servizi</summary>Dettaglio</details>
<div role="grid"><button role="gridcell" onclick="document.body.dataset.day='15'">15</button></div>
<form><button>Invia richiesta</button></form>
<iframe srcdoc='<label>Comune<select><option>Milano</option><option>Roma</option></select></label>'></iframe>`);
const action=async(label,operation='click',value)=>{const controls=await observeControls(page);const target=controls.find(c=>c.label===label);assert.ok(target,label);return controlAction(page,target.id,operation,value)};
let controls=await observeControls(page);const native=controls.find(c=>c.tag==='SELECT'&&c.label==='Operazione');assert.ok(!native.options.includes('Non disponibile'));
assert.deepEqual(await controlAction(page,native.id,'click'),{changed:true});await page.keyboard.press('Escape');
assert.deepEqual(await action('Operazione','select','Scelta medico'),{changed:true});assert.equal(await page.locator('body').getAttribute('data-choice'),'Scelta medico');
assert.deepEqual(await action('Servizio'),{changed:true});controls=await observeControls(page);assert.equal(controls.find(c=>c.label==='Servizio').expanded,true);await action('Cambio medico');assert.equal(await page.locator('body').getAttribute('data-custom'),'selected');
await action('Preferenza');assert.equal((await observeControls(page)).find(c=>c.label==='Preferenza').checked,true);
await action('Prima scelta');assert.equal((await observeControls(page)).find(c=>c.label==='Prima scelta').checked,true);
await action('Altri servizi');assert.equal(await page.locator('details').getAttribute('open'),'');
await action('15');assert.equal(await page.locator('body').getAttribute('data-day'),'15');
await action('Comune','select','Roma');assert.equal(await page.frameLocator('iframe').locator('select').inputValue(),'Roma');
assert.deepEqual(await action('Invia richiesta'),{approval:true});
await page.setContent(`<label>Residenza<select><option value="">Scegli</option><option value="R" label="Residente">Resident code R</option></select></label>`);
await action('Residenza','select','Residente');assert.equal(await page.locator('select').inputValue(),'R');
await page.setContent(`<label>Residenza<select onchange="setTimeout(()=>{const replacement=this.cloneNode(true);replacement.value=this.value;replacement.onchange=null;this.replaceWith(replacement);},0)"><option value="">Scegli</option><option value="R">Residente</option></select></label>`);
await action('Residenza','select','Residente');await page.waitForTimeout(100);assert.equal((await observeControls(page)).find(c=>c.tag==='SELECT').selectedOption,'Residente');
await page.setContent('<button type="button" aria-haspopup="listbox">Choose service</button>');
const old=(await observeControls(page))[0];
await page.locator('button').evaluate(n=>{n.textContent='Delete account';});
await assert.rejects(()=>controlAction(page,old.id,'click'),/Control changed/);
await page.setContent('<label>Choice<select><option>A</option><option>B</option></select></label>');
const stale=(await observeControls(page))[0];await observeControls(page);
await assert.rejects(()=>controlAction(page,stale.id,'select','B'),/observe again/);
await page.setContent('<section><p>We use cookies for advertising. Set your preferences.</p><button type="button">Decline</button></section>');
assert.deepEqual(await action('Decline'),{changed:true});
await page.setContent('<form role=dialog><p>Cookies and advertising preferences</p><div><span><span><span><span><span><button>Decline</button></span></span></span></span></span></div></form>');
assert.deepEqual(await action('Decline'),{changed:true});
await page.setContent('<section><p>Cookies and advertising preferences</p><button>Continue without accepting</button></section>');
assert.deepEqual(await action('Continue without accepting'),{changed:true});
await page.setContent('<form><p>Decline this appointment?</p><button>Decline</button></form>');
assert.deepEqual(await action('Decline'),{approval:true});
await page.setContent('<nav hidden>'+ '<button>Hidden</button>'.repeat(1600)+'</nav><button type=button>Next</button>');
const scanStarted=Date.now();assert.equal((await observeControls(page)).length,1);assert.ok(Date.now()-scanStarted<5000,'Hidden navigation must not cause thousands of sequential browser calls');
await page.setContent(`<table><tr><td>First installment</td><td><a href="https://portal.example/file/one"><img alt="PDF" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'/%3E"></a></td></tr><tr><td>Second installment</td><td><a href="https://portal.example/file/two" title="Scarica PDF"><img alt="PDF" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'/%3E"></a></td></tr></table>`);
const documents=await observeControls(page);assert.equal(documents[0].label,'PDF');assert.equal(documents[1].label,'Scarica PDF');assert.match(documents[0].context,/First installment/);assert.match(documents[1].context,/Second installment/);assert.notEqual(documents[0].href,documents[1].href);
await page.locator('a').first().locator('img').evaluate(img=>img.setAttribute('alt','Delete document'));await assert.rejects(()=>controlAction(page,documents[0].id,'click'),/Control changed/);
console.log('PASS stale control rejection; native/custom dropdowns, accessible names, checkbox/radio state, disclosures, date grid, iframe select; final submission still requires approval.');
}finally{await browser.close();}
