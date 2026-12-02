// Repeatable local acceptance suite. No model calls or real transactions.
import {spawn} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
const origin=process.env.TEST_ORIGIN||'http://127.0.0.1:3000';
const checks=[['regression',['--test',...((await import('node:fs')).readdirSync('tests').filter(n=>n.endsWith('.test.mjs')).map(n=>'tests/'+n))]],['browser controls',['tests/browser-control-formats.mjs']],['authentication and OTP',['tests/auth-resumption.mjs']],['personal details and SMS',['tests/personal-form-flow.mjs']],['payment handoff',['tests/payment-entry-flow.mjs']],['booking approval',['tests/booking-checkout.mjs']],['voice UI recovery',['scripts/verify-voice-ui.mjs']]];
if(process.argv.includes('--openbot'))checks.push(['OpenBot session',['scripts/verify-openbot.mjs']]);
const results=[];
for(const [name,args] of checks){
 console.log('\nChecking '+name);
 const began=Date.now();
 const result=await new Promise(resolve=>{const child=spawn(process.execPath,args,{stdio:'inherit',env:{...process.env,TEST_ORIGIN:origin,TEST_BASE_URL:origin}});let timedOut=false;const timeout=setTimeout(()=>{timedOut=true;child.kill('SIGTERM');},180000);child.on('error',error=>{clearTimeout(timeout);resolve({exitCode:null,error:error.message});});child.on('exit',code=>{clearTimeout(timeout);resolve({exitCode:code,timedOut});});});
 results.push({name,...result,durationMs:Date.now()-began});
}
mkdirSync('output/verification',{recursive:true});
writeFileSync('output/verification/core-latest.json',JSON.stringify({at:new Date().toISOString(),origin,scope:'Local regression and synthetic browser workflows. No claim of live merchant or government completion.',results},null,2));
console.table(results);if(results.some(r=>r.exitCode!==0))process.exitCode=1;
