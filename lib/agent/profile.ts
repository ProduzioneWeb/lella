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
export function readProfile(owner:string):Profile|null{try{return validateProfile(JSON.parse(readFileSync(path(owner),'utf8')));}catch{return null;}}
export function saveProfile(owner:string,profile:Profile){const directory=join(process.cwd(),'.local','profiles');mkdirSync(directory,{recursive:true,mode:0o700});const file=path(owner),tmp=file+'.'+randomBytes(6).toString('hex');writeFileSync(tmp,JSON.stringify(profile),{mode:0o600});renameSync(tmp,file);}
