import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {hostedStorage} from '../runtime/session-token';
import {cacheKey,queueWrite,storeContext} from '../runtime/request-store';
const root=()=>process.env.LELLA_SECURE_DIRECTORY||join(process.cwd(),'.local','secure');
function fileKey(){mkdirSync(root(),{recursive:true,mode:0o700});const file=join(root(),'.key');try{writeFileSync(file,randomBytes(32),{flag:'wx',mode:0o600});}catch(e){if((e as NodeJS.ErrnoException).code!=='EEXIST')throw e;}const value=readFileSync(file);if(value.length!==32)throw Error('Invalid secure storage key');return value;}
/** Hosted deployments use a server-only key from the environment; ciphertext lives in Supabase. */
function key(){if(!hostedStorage())return fileKey();const value=Buffer.from(process.env.LELLA_SECURE_KEY||'','hex');if(value.length!==32)throw Error('LELLA_SECURE_KEY must be 32 bytes of hex');return value;}
const id=(owner:string,name:string)=>{if(!owner)throw Error('Owner required');return createHash('sha256').update(owner+'\0'+name).digest('hex');};
function seal(owner:string,name:string,value:unknown){const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),nonce);cipher.setAAD(Buffer.from(id(owner,name)));const encrypted=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]);return Buffer.concat([nonce,cipher.getAuthTag(),encrypted]);}
function open<T>(owner:string,name:string,raw:Buffer):T{const decipher=createDecipheriv('aes-256-gcm',key(),raw.subarray(0,12));decipher.setAAD(Buffer.from(id(owner,name)));decipher.setAuthTag(raw.subarray(12,28));return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)),decipher.final()]).toString());}
function hostedContext(){const ctx=storeContext();if(!ctx)throw Error('Archivio non disponibile fuori da una richiesta.');return ctx;}
export function putSecure<T>(owner:string,name:string,value:T){
 if(hostedStorage()){if(!owner)throw Error('Owner required');const ctx=hostedContext(),payload=seal(owner,name,value).toString('base64');ctx.cache.set(cacheKey(owner,name),payload);queueWrite(ctx,owner,name,payload);return;}
 const aad=id(owner,name),file=join(root(),aad+'.enc'),temp=file+'.'+randomBytes(8).toString('hex');writeFileSync(temp,seal(owner,name,value),{mode:0o600});renameSync(temp,file);
}
export function getSecure<T>(owner:string,name:string):T|null{
 if(hostedStorage()){if(!owner)throw Error('Owner required');const payload=storeContext()?.cache.get(cacheKey(owner,name));return payload?open<T>(owner,name,Buffer.from(payload,'base64')):null;}
 const file=join(root(),id(owner,name)+'.enc');if(!existsSync(file))return null;fileKey();return open<T>(owner,name,readFileSync(file));
}
export function removeSecure(owner:string,name:string){
 if(hostedStorage()){const ctx=hostedContext();ctx.cache.set(cacheKey(owner,name),null);queueWrite(ctx,owner,name,null);return;}
 const file=join(root(),id(owner,name)+'.enc');if(existsSync(file))unlinkSync(file);
}
export type VaultRecord={id:string;origin:string;account:string;kind:'login';username?:string;password:string;created:number};
export function saveLogin(owner:string,origin:string,username:string,password:string){const url=new URL(origin);if(url.protocol!=='https:'||!password||password.length>512||username.length>512)throw Error('Invalid credentials');const records=getSecure<VaultRecord[]>(owner,'vault')||[];const record:VaultRecord={id:randomBytes(16).toString('hex'),origin:url.origin,account:username,kind:'login',username,password,created:Date.now()};putSecure(owner,'vault',[...records.filter(r=>r.origin!==url.origin||r.account!==username),record]);return record.id;}
export function listVault(owner:string){return (getSecure<VaultRecord[]>(owner,'vault')||[]).map(({id,origin,account,kind})=>({id,origin,account,kind}));}
export function lookupLogin(owner:string,origin:string){const matches=(getSecure<VaultRecord[]>(owner,'vault')||[]).filter(r=>r.origin===new URL(origin).origin);return matches.length===1?matches[0]:null;}
export function deleteVault(owner:string,id:string){putSecure(owner,'vault',(getSecure<VaultRecord[]>(owner,'vault')||[]).filter(r=>r.id!==id));}

/** Lets dependency-free modules (agent rules) reach hosted storage without importing it. */
(globalThis as typeof globalThis & {lellaSecureStore?:unknown}).lellaSecureStore={getSecure,putSecure};
