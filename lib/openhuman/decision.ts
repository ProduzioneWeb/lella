import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {access,mkdtemp,rm} from 'node:fs/promises';
import {constants} from 'node:fs';
import {tmpdir} from 'node:os';
import {isAbsolute,join} from 'node:path';
import type {LLMRequest,LLMResult} from '../agent/llm';
import {recordUsage} from '../agent/usage';

export function openHumanConfig(){
 const binary=process.env.LELLA_OPENHUMAN_BINARY,model=process.env.LELLA_OPENHUMAN_MODEL;
 if(!binary||!isAbsolute(binary)||!model||!process.env.OPENAI_API_KEY)throw Error('OpenHuman non configurato: servono un eseguibile compilato (LELLA_OPENHUMAN_BINARY), LELLA_OPENHUMAN_MODEL e OPENAI_API_KEY.');
 return {binary,model};
}
/** OpenHuman proposes; the existing browser worker alone owns session/action authorization.
 * One process per decision prevents cross-user state sharing. Real API credentials stay in Node.
 * No provider replay/fallback on an ambiguous failure. Maximum ONE inference request per decision.
 */
export async function openHumanDecision(input:LLMRequest,signal:AbortSignal,onUsage:(input:number,output:number)=>void,transport:typeof fetch=fetch):Promise<LLMResult>{
 signal.throwIfAborted();
 const {binary,model}=openHumanConfig();await access(binary,constants.X_OK);
 const tools=input.tools as {name:string;input_schema:unknown}[];
 if(tools.length!==1)throw Error('OpenHuman requires one browser action schema');
 const body=JSON.stringify({protocol:1,system:input.system,messages:input.messages,schema:tools[0].input_schema,max_tokens:Math.min(input.max_tokens,1800)});
 if(Buffer.byteLength(body)>12_000_000)throw Error('OpenHuman observation too large');
 const work=await mkdtemp(join(tmpdir(),'lella-openhuman-'));
 const token=randomBytes(32).toString('hex');let calls=0,inTokens=0,outTokens=0;
 const controller=new AbortController();
 const abort=()=>controller.abort();signal.addEventListener('abort',abort,{once:true});
 const deadline=setTimeout(abort,60000);
 const server=createServer(async(req,res)=>{
  const send=(status:number,value:unknown)=>{if(!res.destroyed){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value));}};
  if(req.headers.authorization!==`Bearer ${token}`){send(401,{error:'unauthorized'});return;}
  if(req.method==='GET'&&req.url==='/v1/models'){send(200,{object:'list',data:[{id:model,object:'model',owned_by:'lella'}]});return;}
  if(req.method!=='POST'||req.url!=='/v1/chat/completions'){send(404,{error:'unsupported'});return;}
  if(++calls>1){send(429,{error:'Lella decision call budget exhausted'});return;}
  try{
   let raw='';for await(const chunk of req){raw+=chunk.toString();if(Buffer.byteLength(raw)>12_000_000)throw Error('request too large');}
   const data=JSON.parse(raw);
   // Never forward runtime-selected tools, extra credentials, models or automatic retries.
   const response=await transport('https://api.openai.com/v1/chat/completions',{method:'POST',signal:controller.signal,headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:data.messages,response_format:data.response_format,max_completion_tokens:Math.min(input.max_tokens,1800),stream:false,store:false})});
   if(!response.ok){send(response.status,{error:{message:`Provider HTTP ${response.status}`}});return;}
   const result=await response.json();
   inTokens=result.usage?.prompt_tokens||0;outTokens=result.usage?.completion_tokens||0;
   recordUsage(model,result.usage,input.usageContext);send(200,result);
  }catch{send(502,{error:{message:'OpenHuman provider request failed'}});}
 });
 try{
  await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve());});
  const address=server.address();if(!address||typeof address==='string')throw Error('OpenHuman gateway unavailable');
  const output=await new Promise<string>((resolve,reject)=>{
   const child=spawn(binary,[],{cwd:work,env:{NODE_ENV:process.env.NODE_ENV,PATH:process.env.PATH,XDG_CONFIG_HOME:work,TMPDIR:work,LELLA_OPENHUMAN_GATEWAY:`http://127.0.0.1:${address.port}/v1`,LELLA_OPENHUMAN_TOKEN:token,LELLA_OPENHUMAN_MODEL:model,OPENHUMAN_KEYRING_MASTER_KEY:randomBytes(32).toString('hex')},stdio:['pipe','pipe','pipe']});
   let out='',settled=false;
   const stop=()=>{child.kill('SIGKILL');};
   controller.signal.addEventListener('abort',stop,{once:true});
   child.stdout.on('data',chunk=>{out+=chunk.toString();if(Buffer.byteLength(out)>1_000_000){stop();}});
   // Do not expose runtime logs: they may contain observations or credentials.
   child.stderr.resume();child.stdin.on('error',()=>{});
   const finish=(error?:Error)=>{if(settled)return;settled=true;controller.signal.removeEventListener('abort',stop);error?reject(error):resolve(out);};
   child.on('error',()=>finish(Error('OpenHuman bridge could not start')));
   child.on('close',code=>finish(controller.signal.aborted?Error('OpenHuman decision cancelled or timed out'):code!==0?Error('OpenHuman bridge failed; no action executed'):undefined));
   if(controller.signal.aborted)stop();else child.stdin.end(body+'\n');
  });
  const result=JSON.parse(output.trim());
  if(result.protocol!==1||!result.action||typeof result.action!=='object'||Array.isArray(result.action))throw Error('Invalid OpenHuman decision; no action executed');
  return {content:[{type:'tool_use',id:randomBytes(12).toString('hex'),name:tools[0].name,input:result.action}]};
 }finally{
  clearTimeout(deadline);signal.removeEventListener('abort',abort);controller.abort();server.closeAllConnections();server.close();
  // Charge conservatively if dispatched usage was unavailable; never make errors free retries.
  if(calls)onUsage(inTokens||Math.ceil(body.length/2),outTokens||Math.min(input.max_tokens,1800));
  await rm(work,{recursive:true,force:true});
 }
}
