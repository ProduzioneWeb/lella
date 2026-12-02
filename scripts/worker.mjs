import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
mkdirSync('.local',{recursive:true,mode:0o700});try{writeFileSync('.local/worker-token',randomBytes(32).toString('hex'),{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
const token=readFileSync('.local/worker-token','utf8').trim();let stopped=false;process.on('SIGINT',()=>stopped=true);process.on('SIGTERM',()=>stopped=true);
console.log('Lella worker: attività e routine attive mentre questo processo è in esecuzione.');
while(!stopped){try{const r=await fetch('http://127.0.0.1:3000/api/internal/worker',{method:'POST',headers:{'x-lella-worker':token},signal:AbortSignal.timeout(210000)});if(!r.ok)console.error('Worker request failed:',r.status);}catch{console.error('Server locale non disponibile; nuovo tentativo tra 10 secondi.');}if(!stopped)await new Promise(r=>setTimeout(r,10000));}
