import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const directory=mkdtempSync(join(tmpdir(),'lella-readonly-permissions-'));
process.env.LELLA_RULES_DIRECTORY=directory;
process.on('exit',()=>rmSync(directory,{recursive:true,force:true}));
const {removedPermissions,registerRun}=moduleLoader()('lib/agent/reasoning.ts');
const request='Riapri il portale ufficiale INPS e mostrami il browser per un test di controllo manuale. Solo lettura: non pagare, non inviare moduli e non modificare dati.';

test('mixed Italian browser request retains read-only access and all stated prohibitions',()=>{
 const denied=removedPermissions(request);
 assert.equal(denied.has('browser'),false);assert.equal(denied.has('external'),false);
 for(const permission of ['money','outbound','destructive']) assert.ok(denied.has(permission));
});
test('persisted model-classified restriction does not turn a positive browser request into a ban',()=>{
 const first=registerRun('fixture-owner','main','first',[{id:'message',content:request}]);
 first.apply({messages:[{id:'message',kind:'revoke_permission'}]});first.close();
 const later=registerRun('fixture-owner','main','later',[{id:'next',content:'Usa il browser controllato'}]);
 try{assert.ok(later.allowed('browser'));assert.ok(later.allowed('external'));assert.equal(later.allowed('money'),false);assert.equal(later.allowed('outbound'),false);assert.equal(later.allowed('destructive'),false);}finally{later.close();}
});
test('explicit browser restrictions and unknown restrictions remain blocked',()=>{
 assert.ok(removedPermissions('Non usare il browser.').has('browser'));
 assert.ok(removedPermissions("Do not browse or pay.").has('browser'));
 assert.ok(removedPermissions("Do not browse or pay.").has('money'));
 assert.ok(removedPermissions('Non usare internet; apri solo i documenti locali.').has('external'));
 assert.ok(removedPermissions('Non procedere.').has('all'));
 for(const permission of ['browser','money','outbound']) assert.ok(removedPermissions('Non navigare, pagare o inviare messaggi.').has(permission));
});
test('English mixed clauses preserve the browser request without releasing submission',()=>{
 const denied=removedPermissions('Open the browser. Do not pay or submit, but inspect the page.');
 assert.equal(denied.has('browser'),false);assert.ok(denied.has('money'));assert.ok(denied.has('commitment'));
 const separated=removedPermissions('Non pagare, usa il browser, non inviare moduli.');
 assert.equal(separated.has('browser'),false);assert.ok(separated.has('money'));assert.ok(separated.has('outbound'));
});
