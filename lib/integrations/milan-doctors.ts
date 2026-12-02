import type {Adapter} from '../agent/routing';
const source='https://dati.comune.milano.it/dataset/ds234-sociale-medici-medicina-generale';
export function doctorMatches(records:Record<string,unknown>[],cap:string){
 return records.filter(r=>String(r.CAP)===cap&&Number(r.attivo)===1).map(r=>({name:[r.nomeMedico,r.cognomeMedico].filter(Boolean).join(' '),regionalCode:String(r.codice_regionale_medico||''),address:[r.via,r.civico].filter(Boolean).join(' '),postcode:String(r.CAP),neighborhood:String(r.NIL||''),availability:'not_verified'}));
}
export const milanDoctorsAdapter:Adapter={id:'milan-doctors',kind:'native',effect:'read',capabilities:['milan_doctors'],async execute(input,signal){
 const cap=String((input as {postcode?:unknown})?.postcode||'');
 if(!/^201\d{2}$/.test(cap))throw Error('milan_doctors requires input.postcode: a five-digit Milan postcode supplied by the user.');
 const url=new URL('https://dati.comune.milano.it/api/3/action/datastore_search');
 url.searchParams.set('resource_id','e3b7309a-f84a-422d-a964-bae5d4efa9de');url.searchParams.set('filters',JSON.stringify({CAP:Number(cap),attivo:1}));url.searchParams.set('limit','100');
 url.searchParams.set('fields','nomeMedico,cognomeMedico,codice_regionale_medico,via,civico,CAP,NIL,attivo');
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
 if(!response.ok)throw Error('Official doctor directory unavailable ('+response.status+'). Use ATS interactive search; do not repeat this lookup unchanged.');
 const body=await response.json();if(body.success!==true||!Array.isArray(body.result?.records))throw Error('Official doctor directory format changed');
 return {url:source,source,retrievedAt:new Date().toISOString(),matches:doctorMatches(body.result.records,cap),total:body.result.total,notice:'Public directory of active doctors, not confirmed availability or enrollment. Postcode is not distance ranking. Verify availability at https://www.ats-milano.it/trova-medico or the authenticated Fascicolo Sanitario before choosing. Never claim enrollment from this result.'};
}};

/** Only trigger discovery for a doctor-related current goal and an explicit user postcode. */
export function doctorDiscoveryPostcode(goal:string,userMessages:string[]){
 if(!/medic[oi]|family doctor|general practitioner|\bgp\b/i.test(goal))return null;
 for(const message of [...userMessages].reverse()){
  const matches=message.match(/\b201\d{2}\b/g);
  if(matches?.length)return matches.at(-1)!;
 }
 return null;
}
