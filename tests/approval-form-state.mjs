import {chromium} from 'playwright-core';import assert from 'node:assert/strict';import {moduleLoader} from './server-module-loader.mjs';
const {pageDigest}=moduleLoader()('lib/browser-controls.ts');const browser=await chromium.launch({channel:'chrome',headless:true});
try{const page=await browser.newPage();await page.setContent('<label>Recipient<input value="original@example.com"></label><select><option>A</option><option>B</option></select><input type="checkbox"><textarea>Original message</textarea><iframe srcdoc="<input value=original>"></iframe>');
 let digest=await pageDigest(page);assert.equal(await pageDigest(page),digest);
 for(const change of [()=>page.locator('input').first().fill('changed@example.com'),()=>page.locator('select').selectOption('B'),()=>page.locator('[type=checkbox]').check(),()=>page.locator('textarea').fill('Changed message'),()=>page.frameLocator('iframe').locator('input').fill('changed')]){await change();const updated=await pageDigest(page);assert.notEqual(updated,digest);digest=updated;}
 console.log('PASS approval digest changes for recipient, dropdown, checkbox, message and iframe edits; stable when unchanged.');
}finally{await browser.close();}
