import {randomBytes,timingSafeEqual} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
export function workerSecret(){const dir=join(process.cwd(),'.local');mkdirSync(dir,{recursive:true,mode:0o700});const file=join(dir,'worker-token');try{writeFileSync(file,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'});}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;}return readFileSync(file,'utf8').trim();}
export function validWorker(value:string|null){const expected=Buffer.from(workerSecret()),actual=Buffer.from(value||'');return actual.length===expected.length&&timingSafeEqual(actual,expected);}
