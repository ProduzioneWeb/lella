import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
export type AndroidGrant={kind:'adb';host:string;port:number;code:string;expires:number};
export function androidOperation(link:AndroidGrant,op:string,kw:Record<string,unknown>){
 return new Promise<any>((resolveResult,reject)=>{
 const process=spawn('python3',[resolve('scripts/phone-harness-android.py')],{stdio:['pipe','pipe','pipe']});let output='';let settled=false;
 const timer=setTimeout(()=>{process.kill('SIGKILL');fail();},45000);
 function fail(){if(settled)return;settled=true;clearTimeout(timer);reject(Error('Phone Harness: telefono Android non raggiungibile o comando non supportato.'));}
 process.stdout.on('data',chunk=>{output+=chunk.toString();if(output.length>16000000){process.kill('SIGKILL');fail();}});process.stderr.resume();process.on('error',fail);
 process.on('close',code=>{if(settled)return;if(code!==0)return fail();try{const parsed=JSON.parse(output);if(!('result' in parsed))return fail();settled=true;clearTimeout(timer);resolveResult(parsed.result);}catch{fail();}});
 process.stdin.on('error',fail);process.stdin.end(JSON.stringify({link,op,kw}));
 });
}
