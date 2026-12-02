import {spawn,type ChildProcess} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:net';
import {lookup} from 'node:dns/promises';
import {stat} from 'node:fs/promises';
import {chromium,type Browser} from 'playwright-core';
import {getSecure} from '../agent/secure-store';

/** Provisioned explicitly by the operator; never accept these values from model arguments. */
export type OrgoBinding={computerId:string;apiKey:string;sshHost:string;sshPort:number;privateKeyPath:string;knownHostsPath:string;expires:number};
const connections=new Map<string,{process:ChildProcess;port:number}>();
const connecting=new Map<string,Promise<{browser:Browser;id:string;expires:number}>>();
export function orgoIdentity(owner:string){return createHash('sha256').update('orgo:'+owner).digest('hex');}
export function validateOrgoBinding(b:OrgoBinding){
 if(!/^[a-zA-Z0-9-]{8,80}$/.test(b.computerId)||!b.apiKey||!Number.isFinite(b.expires)||b.expires<=Date.now())throw Error('Orgo: computer non configurato o scaduto.');
 if(!/^[a-zA-Z0-9][a-zA-Z0-9.-]+$/.test(b.sshHost)||!Number.isInteger(b.sshPort)||b.sshPort<1||b.sshPort>65535||!b.privateKeyPath.startsWith('/')||!b.knownHostsPath.startsWith('/'))throw Error('Orgo: connessione non valida.');
 return b;
}
export function orgoBinding(owner:string){const value=getSecure<OrgoBinding>(owner,'orgo-computer');if(!value)throw Error('Orgo: collega un computer a questo account prima di navigare.');return validateOrgoBinding(value);}
async function api(b:OrgoBinding,suffix='',body?:object){
 const response=await fetch('https://www.orgo.ai/api/computers/'+encodeURIComponent(b.computerId)+suffix,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+b.apiKey,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(45000),cache:'no-store'});
 if(!response.ok)throw Error(`Orgo: richiesta rifiutata (HTTP ${response.status}).`);
 return response.json();
}
async function freePort(){return new Promise<number>((resolve,reject)=>{const server=createServer();server.on('error',reject);server.listen(0,'127.0.0.1',()=>{const address=server.address();if(!address||typeof address==='string'){server.close();reject(Error('Orgo: porta locale non disponibile.'));return;}server.close(e=>e?reject(e):resolve(address.port));});});}
// Fixed bootstrap only. No model-supplied shell, remote downloads, public debugging port or user profile.
export const ORGO_BROWSER_BOOTSTRAP=`if ! curl -fsS http://127.0.0.1:9222/json/version >/dev/null; then
 BIN=$(command -v google-chrome || command -v chromium || command -v chromium-browser) || exit 1
 nohup "$BIN" --no-sandbox --remote-debugging-address=127.0.0.1 --remote-debugging-port=9222 --user-data-dir=/tmp/lella-orgo-browser --no-first-run --no-default-browser-check about:blank >/tmp/lella-orgo-browser.log 2>&1 </dev/null &
 sleep 2
fi
curl -fsS http://127.0.0.1:9222/json/version >/dev/null`;
async function connect(owner:string,restore:boolean){
 const b=orgoBinding(owner),identity=orgoIdentity(owner);
 const remote=await api(b);if(remote.id!==b.computerId||remote.status!=='running')throw Error('Orgo: il computer non è in esecuzione.');
 const expires=Math.min(b.expires,remote.ends_at?Date.parse(remote.ends_at):b.expires);if(!Number.isFinite(expires)||expires<=Date.now())throw Error('Orgo: sessione scaduta.');
 let tunnel=connections.get(identity);
 if(!tunnel||tunnel.process.exitCode!==null||tunnel.process.killed){
  const addresses=await lookup(b.sshHost,{all:true,family:4});
  if(!addresses.length||addresses.some(({address})=>/^(0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address)))throw Error('Orgo: endpoint SSH privato non consentito.');
  for(const file of [b.privateKeyPath,b.knownHostsPath]){const info=await stat(file);if(!info.isFile()||(info.mode&0o077)!==0)throw Error('Orgo: i file SSH devono avere permessi 600.');}
  if(!restore){const ready=await api(b,'/bash',{command:ORGO_BROWSER_BOOTSTRAP,timeout:15});if(!ready.success||ready.exit_code!==0)throw Error('Orgo: avvio Chromium non riuscito.');}
  const port=await freePort();
  const child=spawn('ssh',['-N','-T','-F','/dev/null','-o','BatchMode=yes','-o','ExitOnForwardFailure=yes','-o','StrictHostKeyChecking=yes','-o',`UserKnownHostsFile=${b.knownHostsPath}`,'-o','IdentitiesOnly=yes','-o','ConnectTimeout=10','-o','ServerAliveInterval=15','-i',b.privateKeyPath,'-p',String(b.sshPort),'-L',`127.0.0.1:${port}:127.0.0.1:9222`,`root@${b.sshHost}`],{stdio:'ignore'});
  child.on('error',()=>{connections.delete(identity);});child.on('exit',()=>{if(connections.get(identity)?.process===child)connections.delete(identity);});
  tunnel={process:child,port};connections.set(identity,tunnel);
  const timer=setTimeout(()=>releaseOrgo(owner),Math.max(1,expires-Date.now()));timer.unref();
 }
 try{
  for(let attempt=0;attempt<30;attempt++){
   if(tunnel.process.exitCode!==null||tunnel.process.killed)throw Error('Orgo: connessione SSH terminata.');
   try{const browser=await chromium.connectOverCDP(`http://127.0.0.1:${tunnel.port}`,{timeout:1000});return {browser,id:b.computerId,expires};}catch{if(attempt===29)throw Error('Orgo: collegamento al browser non riuscito.');await new Promise(r=>setTimeout(r,250));}
  }
  throw Error('Orgo: browser non disponibile.');
 }catch(error){releaseOrgo(owner);throw error;}
}
export async function connectOrgo(owner:string,restore=false){
 if(!owner)throw Error('Orgo: account richiesto.');
 const pending=connecting.get(owner);if(pending)throw Error('Orgo: connessione già in corso. Riprova tra poco.');
 const work=connect(owner,restore);connecting.set(owner,work);try{return await work;}finally{connecting.delete(owner);}
}
/** Disconnect only; provider auto-expiry is retained. No implicit rentals, upgrades or renewal. */
export function releaseOrgo(owner:string){const identity=orgoIdentity(owner);connections.get(identity)?.process.kill();connections.delete(identity);}
