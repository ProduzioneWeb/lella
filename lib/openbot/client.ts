import {createHmac,createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
import {BrowserRuntimeUnavailable} from '../browser-runtime-error';

export function computerId(owner:string,key:string){if(!owner||!key)throw Error('OpenBot requires an authenticated owner');return createHash('sha256').update(JSON.stringify([owner,key])).digest('hex').slice(0,48);}
function config(){
 const endpoint=new URL(process.env.LELLA_OPENBOT_URL||'http://127.0.0.1:4312');
 // Local supervisor only: never forward its credentials to arbitrary endpoints.
 if(endpoint.origin!=='http://127.0.0.1:4312'||endpoint.pathname!=='/'||endpoint.search||endpoint.username||endpoint.password)throw Error('OpenBot supervisor must use the local endpoint');
 const token=process.env.LELLA_OPENBOT_SUPERVISOR_TOKEN,secret=process.env.LELLA_OPENBOT_COMPUTER_SECRET;
 if(!token||token.length<24||!secret||secret.length<24)throw Error('Configure OpenBot supervisor and computer secrets');
 return {endpoint,token,secret};
}
async function operation(id:string,action:'ensure'|'stop'){
 if(!/^[a-f0-9]{48}$/.test(id))throw Error('Invalid computer identity');
 const {endpoint,token}=config();let response:Response;
 try{response=await fetch(new URL(`/computers/${id}/${action}`,endpoint),{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:'{}',redirect:'error',signal:AbortSignal.timeout(90000)});}
 catch{throw new BrowserRuntimeUnavailable('computer');}
 if(response.status>=500)throw new BrowserRuntimeUnavailable('computer');
 if(!response.ok)throw Error(`OpenBot ${action} failed (${response.status})`);
 return response.json() as Promise<{botId:string;container:string;port?:number;url?:string;status:string}>;
}
export async function connectComputer(id:string,existingOnly=false){
 if(!/^[a-f0-9]{48}$/.test(id))throw Error('Invalid computer identity');
 let state:{botId:string;container:string;port?:number;url?:string;status:string};
 if(existingOnly){
  const {endpoint,token}=config();
  let response:Response;try{response=await fetch(new URL('/computers',endpoint),{headers:{authorization:`Bearer ${token}`},redirect:'error',signal:AbortSignal.timeout(10000)});}catch{throw new BrowserRuntimeUnavailable('computer');}
  if(!response.ok)throw new BrowserRuntimeUnavailable('computer');
  const data=await response.json();
  const found=Array.isArray(data.computers)?data.computers.find((c:{botId?:string})=>c.botId===id):undefined;
  if(!found||found.status!=='running')throw new BrowserRuntimeUnavailable('computer');
  state={...found,url:`http://127.0.0.1:${found.port}`};
 }else state=await operation(id,'ensure');
 if(state.botId!==id||state.container!==`lella-computer-${id}`||!Number.isInteger(state.port)||state.port!<1024||state.port!>65535||state.url!==`http://127.0.0.1:${state.port}`)throw Error('Unexpected OpenBot computer endpoint');
 const {secret}=config();const token=createHmac('sha256',secret).update('opendots-computer:'+id).digest('hex');
 let browser;
 try{browser=await chromium.connectOverCDP(`ws://127.0.0.1:${state.port}/lella/cdp`,{headers:{authorization:'Bearer '+token,'x-openbot-bot-id':id},timeout:90000});}
 catch{throw new BrowserRuntimeUnavailable('connection');}
 return browser;
}
export async function stopComputer(id:string){await operation(id,'stop');}

/** Private endpoint on the same owner-bound computer, never a host desktop. */
export async function selectDesktopControl(id:string,marker:string,value:string){
 const state=await operation(id,'ensure');
 if(state.botId!==id||state.container!==`lella-computer-${id}`||!Number.isInteger(state.port)||state.port!<1024||state.port!>65535||state.url!==`http://127.0.0.1:${state.port}`)throw Error('Unexpected OpenBot computer endpoint');
 const {secret}=config();const token=createHmac('sha256',secret).update('opendots-computer:'+id).digest('hex');
 const response=await fetch(`${state.url}/lella/desktop`,{method:'POST',headers:{authorization:'Bearer '+token,'x-openbot-bot-id':id,'content-type':'application/json'},body:JSON.stringify({action:'select',marker,value}),redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!response.ok||(await response.json()).selected!==true)throw Error('Desktop selection unavailable');
}
