// Hosted storage is reached through the registered secure store (see secure-store.ts);
// no relative imports, so this module can be evaluated standalone in tests.
type HostedStore={getSecure<T>(owner:string,name:string):T|null;putSecure<T>(owner:string,name:string,value:T):void};
const hostedStorage=()=>process.env.LELLA_STORAGE==='supabase';
const hostedStore=()=>{const store=(globalThis as typeof globalThis & {lellaSecureStore?:HostedStore}).lellaSecureStore;if(!store)throw Error('Archivio non disponibile');return store;};
const getSecure=<T,>(owner:string,name:string)=>hostedStore().getSecure<T>(owner,name);
const putSecure=<T,>(owner:string,name:string,value:T)=>hostedStore().putSecure(owner,name,value);
import {createHash,randomBytes} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
export const profileFields=['name','city','country','timezone','language','preferences','providers'] as const;
export type Profile=Record<typeof profileFields[number],string>;
export function validateProfile(input:unknown):Profile {
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Profilo non valido');
 const out={} as Profile;
 for(const field of profileFields){const value=(input as Record<string,unknown>)[field];if(typeof value!=='string'||value.length>(field==='preferences'?1000:200))throw Error('Campo non valido');out[field]=value.trim();}
 if(out.timezone)try{new Intl.DateTimeFormat('it',{timeZone:out.timezone}).format();}catch{throw Error('Fuso orario non valido');}
 return out;
}
function path(owner:string){return join(process.cwd(),'.local','profiles',createHash('sha256').update(owner).digest('hex')+'.json');}
export function readProfile(owner:string):Profile|null{if(hostedStorage()){try{const v=getSecure<unknown>(owner,'profile');return v?validateProfile(v):null;}catch{return null;}}try{return validateProfile(JSON.parse(readFileSync(path(owner),'utf8')));}catch{return null;}}
export function saveProfile(owner:string,profile:Profile){if(hostedStorage()){putSecure(owner,'profile',profile);return;}const directory=join(process.cwd(),'.local','profiles');mkdirSync(directory,{recursive:true,mode:0o700});const file=path(owner),tmp=file+'.'+randomBytes(6).toString('hex');writeFileSync(tmp,JSON.stringify(profile),{mode:0o600});renameSync(tmp,file);}
