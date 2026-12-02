// Controlled acceptance tests, not a claim of vendor parity or real transactions.
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
const cases=[
 ['navigation-auth-approval-resume','tests/browser-runtime-e2e.mjs'],
 ['form-controls','tests/browser-control-formats.mjs'],
 ['private-profile-and-documents','tests/private-profile-documents.mjs'],
 ['personal-work-continuity','tests/account-context-browser.mjs'],
 ['composer-stability','tests/composer-position-browser.mjs']
];
const results=[];
for(const [id,file] of cases){
 console.log(`Checking ${id}`);
 const result=spawnSync(process.execPath,[file],{encoding:'utf8',timeout:180000,env:{...process.env,TEST_ORIGIN:process.env.TEST_ORIGIN||'http://127.0.0.1:3000'}});
 results.push({id,passed:result.status===0,output:(result.stdout+'\n'+result.stderr).trim(),error:result.error?.message});
 console.log(result.status===0?'PASS':'FAIL');
}
mkdirSync('output/verification',{recursive:true});
writeFileSync('output/verification/agent-experience.json',JSON.stringify({at:new Date().toISOString(),scope:'Synthetic pages, mocked model decisions; no proof of third-party service completion or Muse/Hark parity',results},null,2));
process.exitCode=results.every(r=>r.passed)?0:1;
