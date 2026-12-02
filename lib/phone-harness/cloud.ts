import {getSecure} from '../agent/secure-store';
type CloudSession={id:string;status?:string;state?:string;platform?:string;expires_at?:number;control?:{url?:string;token?:string};adb?:{host:string;port:number;code:string}};
export async function phoneCloudRequest(owner:string,path:string){
 const record=getSecure<{key:string}>(owner,'phone-harness-api-key');
 if(!record?.key)throw Error('Phone Harness: salva prima la chiave API in Account collegati.');
 if(!/^\/(me|sessions(?:\/[a-zA-Z0-9_-]+)?)$/.test(path))throw Error('Phone Harness: percorso non valido.');
 const response=await fetch('https://api.phone-harness.com'+path,{headers:{Authorization:'Bearer '+record.key,Accept:'application/json','User-Agent':'phone-harness-cli'},redirect:'error',signal:AbortSignal.timeout(20000),cache:'no-store'});
 if(!response.ok)throw Error(response.status===401?'Phone Harness: chiave API rifiutata.':response.status===403?'Phone Harness: account non abilitato per questa operazione.':`Phone Harness: servizio non disponibile (${response.status}).`);
 return response.json();
}
export async function phoneCloudStatus(owner:string){
 const me=await phoneCloudRequest(owner,'/me');const sessions=await phoneCloudRequest(owner,'/sessions');
 if(!Array.isArray(sessions))throw Error('Phone Harness: elenco sessioni non valido.');
 return {authenticated:true,balanceCents:me.balance_cents,priceCentsPerMinute:me.price_cents_per_minute,canRent:me.can_rent!==false,devices:(Array.isArray(me.available)?me.available:[]).map((d:Record<string,unknown>)=>({id:d.id,label:d.label,platform:d.platform,kind:d.kind,state:d.state})),sessions:sessions.map((s:CloudSession)=>({id:s.id,platform:s.platform,state:s.state||s.status,httpsControl:!!s.control?.url})),message:sessions.length?'Account verificato. Sessioni disponibili.':'Account verificato. Nessun telefono avviato.'};
}
export async function discoverPhoneGrant(owner:string){
 const sessions=await phoneCloudRequest(owner,'/sessions');
 if(!Array.isArray(sessions))throw Error('Phone Harness: elenco sessioni non valido.');
 const usable:CloudSession[]=[];
 for(const s of sessions.slice(0,20)){
 if(typeof s.id!=='string')continue;
 const detail:CloudSession=await phoneCloudRequest(owner,'/sessions/'+encodeURIComponent(s.id));
 if((detail.control?.url&&detail.control?.token||detail.adb?.host&&detail.adb?.code)&&Number(detail.expires_at)*1000>Date.now())usable.push(detail);
 }
 if(usable.length!==1)throw Error(usable.length?'Phone Harness: più telefoni disponibili. Seleziona una sola sessione nel dashboard.':'Phone Harness: nessun telefono attivo. Avvia un telefono nel dashboard Phone Harness.');
 const s=usable[0];if(s.adb?.host&&s.adb?.code)return {kind:'adb' as const,host:s.adb.host,port:s.adb.port,code:s.adb.code,expires:Number(s.expires_at)*1000};const value={url:s.control!.url!,token:s.control!.token!,expires:Number(s.expires_at)*1000};
 // Validation is performed by the session layer before storing or contacting this URL.
 return value;
}
