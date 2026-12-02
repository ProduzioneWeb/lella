import {chromium} from 'playwright-core';import assert from 'node:assert/strict';import {moduleLoader} from './server-module-loader.mjs';
const {observeControls,controlAction}=moduleLoader()('lib/browser-controls.ts');
const browser=await chromium.launch({channel:'chrome',headless:true});
try{const page=await browser.newPage();
async function click(body){await page.setContent(body);const controls=await observeControls(page);return controlAction(page,controls.find(c=>c.label==='OK').id,'click');}
assert.deepEqual(await click('<div role="alertdialog"><span class="a-AlertMessage-title u-vh">Confirmation</span><p>Si avvisa che i servizi di Scelta e Revoca del medico in Lombardia stanno subendo notevoli rallentamenti.</p><button type="button" onclick="this.parentElement.remove()">OK</button></div><label>Operazione<select><option>Scelta medico</option></select></label>'),{changed:true});assert.equal(await page.locator('[role=alertdialog]').count(),0);assert.ok((await observeControls(page)).some(c=>c.tag==='SELECT'));
for(const text of ['Confermi di inviare la richiesta?','Servizi in manutenzione: confermare il pagamento?','Autorizzi il cambio medico?'])assert.deepEqual(await click(`<div role="dialog"><p>${text}</p><button type="button">OK</button></div>`),{approval:true});
assert.deepEqual(await click('<form><div role="dialog"><p>Servizi in manutenzione</p><button>OK</button></div></form>'),{approval:true});
assert.deepEqual(await click('<button type="button">OK</button>'),{approval:true});
console.log('PASS informational service-delay notice dismissed; subsequent select remains available; ambiguous OK, consent, payment and actual submits stay approval-gated.');
}finally{await browser.close();}
