import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import path from 'node:path';
import type {Session} from '../browser-session';
/** Supplemental read-only DOM inspection. Does not run Browser Use's autonomous agent. */
export async function browserUseObservation(session:Session,url:string,signal:AbortSignal):Promise<string|null>{
 const python=process.env.LELLA_BROWSER_USE_PYTHON||path.join(process.cwd(),'.local/browser-use-venv/bin/python');
 if(process.env.LELLA_BROWSER_USE==='off'||!session.cdpUrl||!existsSync(python)||session.awaitingLogin||session.manual||session.paymentEntryUrl)return null;
 return new Promise((resolve,reject)=>{
  const child=spawn(python,[path.join(process.cwd(),'integrations/browser-use/observe.py')],{stdio:['pipe','pipe','ignore'],signal,env:{...process.env,ANONYMIZED_TELEMETRY:'false',DO_NOT_TRACK:'1',BROWSER_USE_LOGGING_LEVEL:'critical'}});
  let output='';const timer=setTimeout(()=>child.kill(),25000);
  child.stdout.on('data',chunk=>{output+=chunk.toString();if(output.length>100000)child.kill();});
  child.on('error',()=>{clearTimeout(timer);reject(Error('Browser Use observer unavailable'));});
  child.on('close',code=>{clearTimeout(timer);if(code!==0)return reject(Error('Browser Use observer failed'));try{const line=output.trim().split('\n').findLast(line=>line.startsWith('{'));const data=JSON.parse(line||'{}');resolve(data.url===url&&typeof data.text==='string'?data.text:null);}catch{reject(Error('Invalid Browser Use observation'));}});
  child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify({cdpUrl:session.cdpUrl,url})+'\n');
 });
}
