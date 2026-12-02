// Executes only synthetic controls in a disposable, isolated computer. No model calls.
import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
const name='lella-desktop-verification';
const token=randomBytes(32).toString('hex');
const run=(args,opts={})=>execFileSync('docker',args,{encoding:'utf8',...opts});
const test=`
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const headers={authorization:'Bearer '+process.env.COMPUTER_TOKEN,'x-openbot-bot-id':process.env.COMPUTER_BOT_ID,'content-type':'application/json'};
for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:4100/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,500));}
assert.equal((await fetch('http://127.0.0.1:4101/snapshot',{method:'POST',headers,body:'{}'})).status,200);
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222');
try{
const page=browser.contexts()[0].pages()[0];const marker='lella-select-'+ 'a'.repeat(32);
await page.setContent('<title>Test</title><select aria-label="'+marker+'"><option>Rome</option><option>Milan</option></select>');
const call=body=>fetch('http://127.0.0.1:4100/lella/desktop',{method:'POST',headers,body:JSON.stringify(body)});
assert.equal((await (await call({action:'status'})).json()).available,true);
const result=await call({action:'select',marker,value:'Milan'});assert.equal(result.status,200,await result.text());
assert.equal(await page.locator('select').inputValue(),'Milan');
assert.equal((await call({action:'click',marker,value:'Milan'})).status,409);
assert.equal((await fetch('http://127.0.0.1:4100/lella/desktop',{method:'POST',body:'{}'})).status,401);
console.log('PASS real desktop selection, DOM verification, command rejection and unauthenticated rejection');
}finally{await browser.close();}
`;
try{
 run(['run','-d','--name',name,'--init','--cap-drop','ALL','--security-opt','no-new-privileges','-e','COMPUTER_TOKEN='+token,'-e','COMPUTER_BOT_ID=desktop-verification','-e','COMPUTER_BROWSER_MODE=headed','lella-openbot-computer:b6932d3-desktop-v1']);
 console.log(run(['exec','-i',name,'node','--input-type=module'],{input:test}));
 run(['restart',name]);
 console.log(run(['exec','-i',name,'node','--input-type=module'],{input:test}));
 console.log('PASS restart recovery');
}finally{run(['rm','-f',name]);}
