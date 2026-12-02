import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
const exec=promisify(execFile),bin=new URL('../node_modules/.bin/agent-browser',import.meta.url).pathname;
const session='lella-evaluation-'+process.pid;
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end('<title>Lella isolated evaluation</title><label>Service<select onchange="document.querySelector(\'output\').textContent=this.value"><option value="">Choose</option><option value="appointment">Appointment</option></select></label><output></output><button disabled>Unavailable</button>');});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const run=async(...args)=>(await exec(bin,['--session',session,'--executable-path','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',...args],{timeout:30000,maxBuffer:100000})).stdout;
try{
 await run('open',`http://127.0.0.1:${server.address().port}`);
 const before=await run('snapshot','-i');assert.match(before,/Service/);
 const ref=before.match(/combobox.*Service.*\[[^\]]*ref=(e\d+)\]/)?.[1];assert.ok(ref,'Observed dropdown ref');
 await run('select','@'+ref,'appointment');
 assert.match(await run('get','value','select'),/appointment/);
 assert.match(await run('get','text','output'),/appointment/);
 console.log(JSON.stringify({result:'PASS',snapshotBytes:Buffer.byteLength(before),checks:['observed native select','selection retained','page change verified'],productionEnabled:false}));
}finally{await run('close').catch(()=>{});server.close();}
