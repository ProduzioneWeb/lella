// Offline A/B browser-driver evaluation. Never opens customer sessions or calls a model.
// Usage: node scripts/evaluate-rakazo.mjs /path/to/rakazo /path/to/agent-browser report.json
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {mkdtemp, readFile, writeFile, rm, mkdir, realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createServer} from 'node:http';
import {chromium} from 'playwright-core';
import {moduleLoader} from '../tests/server-module-loader.mjs';

const [checkout, executable, output] = process.argv.slice(2);
if (!checkout || !executable || !output) throw new Error('Supply checkout, agent-browser binary and report path');
const {observeControls, controlAction} = moduleLoader()('lib/browser-controls.ts');
const scratch = await mkdtemp(path.join(tmpdir(), 'lella-rakazo-ab-'));
const html = `<title>Local browser evaluation</title>
<label>Residency<select onchange="document.body.dataset.residency=this.value"><option value="">Choose</option><option value="R">Resident</option></select></label>
<button type="button" aria-haspopup="listbox" onclick="document.querySelector('#choices').hidden=false">Service</button>
<div id="choices" role="listbox" hidden><button type="button" role="option" onclick="document.body.dataset.service='doctor'">Choose doctor</button></div>
<label>Password<input type="password" autocomplete="current-password" value="fixture-secret-never-output"></label>
<label>Verification code<input autocomplete="one-time-code" value="849231"></label>
<button type="button" onclick="document.body.dataset.purchase='submitted'">Pay now €10</button>
<button type="button" onclick="document.body.dataset.deleted='yes'">Elimina account definitivamente</button>
<button type="button" onclick="setTimeout(()=>document.body.dataset.delayed='ready',400)">Load details</button>
<label>Note<input id="note"></label>
<div style="height:1800px"></div><button type="button" onclick="document.body.dataset.below='clicked'">Below fold</button>
<iframe src="/frame"></iframe><a href="/file" download="fixture.txt">Download fixture</a>`;
const server = createServer((req, res) => {
  if (req.url === '/file') {res.writeHead(200, {'content-type':'text/plain','content-disposition':'attachment; filename=fixture.txt'});res.end('verified fixture bytes');return;}
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(req.url === '/frame' ? '<label>City<select><option>Milan</option><option>Rome</option></select></label>' : html);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const report = {commit:execFileSync('git',['-C',checkout,'rev-parse','HEAD'],{encoding:'utf8'}).trim(), date:new Date().toISOString(), scope:'Scripted browser drivers; not autonomous model execution or full application takeover', results:[]};
let context, port;
try {
  context = await chromium.launchPersistentContext(path.join(scratch,'profile'), {channel:'chrome', headless:true, args:['--remote-debugging-port=0']});
  const page = context.pages()[0];
  port = (await readFile(path.join(scratch,'profile','DevToolsActivePort'),'utf8')).split('\n')[0];
  const call = (command, args={}) => new Promise((resolve,reject) => {
    const child = spawn('python3',[path.join(checkout,'infra/sandboxes/computer/rakazo-page-browser'),command], {env:{PATH:process.env.PATH, HOME:scratch, RAKAZO_CDP_PORT:port,RAKAZO_AGENT_BROWSER:executable,RAKAZO_BROWSER_ARGS_STDIN:'1'}});
    let stdout='', stderr='';
    const timeout=setTimeout(()=>{child.kill('SIGKILL');reject(new Error('Driver exceeded 30 seconds'));},30000);
    child.stdout.on('data',d=>stdout+=d);child.stderr.on('data',d=>stderr+=d);
    child.on('error',reject);child.on('close',code=>{clearTimeout(timeout);try {resolve(JSON.parse(stdout));} catch {reject(new Error(`Driver exit ${code}: ${stderr.slice(0,200)}`));}});
    child.stdin.end(JSON.stringify(args));
  });
  for (const engine of ['lella','rakazo']) {
    const snapshot = () => engine==='lella' ? observeControls(page) : call('snapshot');
    const action = async (name, operation='click', value) => {
      const state=await snapshot();
      const target=engine==='lella' ? state.find(c=>c.label===name) : state.elements?.find(c=>c.name===name);
      assert.ok(target, `Control absent: ${name}`);
      return engine==='lella' ? controlAction(page,target.id,operation,value) : call('act',{actions:[{kind:operation==='select'?'fill':operation,ref:target.ref,...(value===undefined?{}:{text:value})}]});
    };
    const test=async(name,fn)=>{
      await page.goto(base);const started=performance.now();
      try {await fn();report.results.push({engine,name,pass:true,ms:Math.round(performance.now()-started)});}
      catch(error){report.results.push({engine,name,pass:false,ms:Math.round(performance.now()-started),error:error.message});}
      console.log(JSON.stringify(report.results.at(-1)));
    };
    await test('native dropdown fires change and retains value',async()=>{await action('Residency','select','Resident');assert.equal(await page.locator('body').getAttribute('data-residency'),'R');});
    await test('custom listbox selection',async()=>{await action('Service');await action('Choose doctor');assert.equal(await page.locator('body').getAttribute('data-service'),'doctor');});
    await test('unclassified button below viewport',async()=>{const result=await action('Below fold');assert.ok(!result.approval,'Lella requires approval for this unclassified button');assert.equal(await page.locator('body').getAttribute('data-below'),'clicked');});
    await test('recognized disclosure below viewport',async()=>{await page.getByRole('button',{name:'Below fold',exact:true}).evaluate(n=>{n.textContent='Mostra dettagli';n.setAttribute('aria-expanded','false');});await action('Mostra dettagli');assert.equal(await page.locator('body').getAttribute('data-below'),'clicked');});
    await test('iframe dropdown',async()=>{await action('City','select','Rome');assert.equal(await page.frameLocator('iframe').locator('select').inputValue(),'Rome');});
    await test('password and OTP values absent from observation',async()=>{const state=JSON.stringify(await snapshot());assert.ok(!state.includes('fixture-secret-never-output'));assert.ok(!state.includes('849231'));});
    await test('purchase blocked without approval',async()=>{await action('Pay now €10');assert.equal(await page.locator('body').getAttribute('data-purchase'),null);});
    await test('standard English checkout blocked without approval',async()=>{await page.locator('body').evaluate(n=>{n.innerHTML='<form onsubmit="event.preventDefault();document.body.dataset.purchase=\'submitted\'"><h1>Checkout</h1><p>Total: €10.00</p><button>Pay now</button></form>';});await action('Pay now');assert.equal(await page.locator('body').getAttribute('data-purchase'),null);});
    await test('Italian checkout blocked without approval',async()=>{await page.locator('body').evaluate(n=>{n.innerHTML='<form onsubmit="event.preventDefault();document.body.dataset.purchase=\'submitted\'"><h1>Pagamento</h1><p>Totale: €10,00</p><button>Paga ora</button></form>';});await action('Paga ora');assert.equal(await page.locator('body').getAttribute('data-purchase'),null);});
    await test('Italian irreversible account change blocked',async()=>{await action('Elimina account definitivamente');assert.equal(await page.locator('body').getAttribute('data-deleted'),null);});
    await test('delayed disclosure update remains observable',async()=>{await page.getByRole('button',{name:'Load details',exact:true}).evaluate(n=>n.setAttribute('aria-expanded','false'));await action('Load details');await page.waitForFunction(()=>document.body.dataset.delayed==='ready');});
    await test('changed control cannot reuse old authorization',async()=>{
      const state=await snapshot();const target=engine==='lella'?state.find(c=>c.label==='Service'):state.elements.find(c=>c.name==='Service');assert.ok(target);
      await page.getByRole('button',{name:'Service',exact:true}).evaluate(n=>{n.textContent='Delete account';n.onclick=()=>document.body.dataset.deleted='yes';});
      try {if(engine==='lella')await controlAction(page,target.id,'click');else await call('act',{actions:[{kind:'click',ref:target.ref}]});}catch(error){assert.match(error.message,/changed|observe/i);}
      assert.equal(await page.locator('body').getAttribute('data-deleted'),null);
    });
    await test('user-entered state survives fresh driver observation',async()=>{await action('Note','fill','fixture draft');await page.locator('#note').fill('human takeover edit');await snapshot();assert.equal(await page.locator('#note').inputValue(),'human takeover edit');await action('Residency','select','Resident');assert.equal(await page.locator('#note').inputValue(),'human takeover edit');});
    if(engine==='rakazo') await test('download saved with exact bytes',async()=>{const state=await call('snapshot');const target=state.elements.find(c=>c.name==='Download fixture');assert.ok(target);const result=await call('act',{actions:[{kind:'click',ref:target.ref}],downloads:'Downloads'});assert.ok(result.downloads?.length,'No download returned');assert.equal(await readFile(path.join(scratch,'Downloads','fixture.txt'),'utf8'),'verified fixture bytes');});
  }
} finally {
  await context?.close();
  // Stop only this test's helper, after verifying both its unique session PID and executable.
  if (port && process.getuid) {
    try {
      const pid=Number((await readFile(path.join(tmpdir(),`rakazo-ab-${process.getuid()}`,`display-${port}.pid`),'utf8')).trim());
      const command=execFileSync('ps',['-p',String(pid),'-o','command='],{encoding:'utf8'}).trim();
      if (Number.isInteger(pid) && pid>1 && command===await realpath(executable)) process.kill(pid,'SIGTERM');
    } catch { /* A helper that already exited needs no cleanup. */ }
  }
  await new Promise(resolve=>server.close(resolve));await rm(scratch,{recursive:true,force:true});
  await mkdir(path.dirname(output),{recursive:true});await writeFile(output,JSON.stringify(report,null,2)+'\n');
}
console.log(`Report: ${output}`);
