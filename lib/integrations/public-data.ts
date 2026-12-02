import type {Adapter} from '../agent/routing';
const cache=new Map<string,{expires:number;value:unknown}>();
async function readDataset(url:string,signal:AbortSignal){
 const saved=cache.get(url);if(saved&&saved.expires>Date.now())return saved.value;
 const response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),redirect:'error'});
 if(!response.ok)throw Error(`Dataset unavailable (${response.status})`);
 const text=await response.text();if(text.length>12_000_000)throw Error('Dataset too large');
 const value:unknown=JSON.parse(text);cache.set(url,{expires:Date.now()+3600000,value});return value;
}
const datasets={population:'popolazione_residente_export.json',residency:'cambi_residenza.json',certificates:'certificati_export.json',access:'accessi_export.json'} as const;
export const anprDataAdapter:Adapter={id:'anpr-open-data',kind:'native',effect:'read',capabilities:['anpr_statistics'],async execute(input,signal){
 const dataset=(input as {dataset?:string})?.dataset;if(!dataset||!(dataset in datasets))throw Error('Choose dataset: population, residency, certificates, access');
 const url=`https://raw.githubusercontent.com/italia/anpr-opendata/main/data/${datasets[dataset as keyof typeof datasets]}`;
 const data=await readDataset(url,signal);return {source:url,retrievedAt:new Date().toISOString(),notice:'Aggregate public statistics only. Not a citizen record or transaction result.',data:Array.isArray(data)?data.slice(-24):data};
}};
export const concorsiAdapter:Adapter={id:'concorsi-bridge',kind:'native',effect:'read',capabilities:['public_competitions'],async execute(input,signal){
 const query=String((input as {query?:string})?.query||'').trim().toLocaleLowerCase('it');if(query.length>200)throw Error('Query too long');
 const source='https://raw.githubusercontent.com/davidebr90/concorsi-bridge/main/data/bandi.json';
 const data=await readDataset(source,signal);const rows=Array.isArray(data)?data:(data as {bandi?:unknown[]})?.bandi;
 if(!Array.isArray(rows))throw Error('Upstream competition dataset format changed');
 const matches=rows.filter(row=>query.split(/\s+/).every(word=>JSON.stringify(row).toLocaleLowerCase('it').includes(word)));
 return {source,updatedAt:!Array.isArray(data)?(data as {aggiornato?:string}).aggiornato:undefined,retrievedAt:new Date().toISOString(),matches:matches.slice(0,10),total:matches.length,notice:'Discovery dataset from Concorsi Bridge, not official eligibility evidence. Verify deadlines and requirements against each official inPA notice before applying. Inferred qualifications are not confirmed requirements.'};
}};
