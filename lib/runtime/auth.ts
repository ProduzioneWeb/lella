import {createHash,randomBytes} from 'node:crypto';
import {getSecure,putSecure,removeSecure} from '../agent/secure-store';
export type AppSession={owner:string;email:string;expires:number};
export function authRequired(){return process.env.LELLA_AUTH_REQUIRED==='true'||!!process.env.LELLA_PUBLIC_ORIGIN;}
export function allowedOrigin(origin:string|null,host:string|null){if(!origin||!host)return false;try{const url=new URL(origin);if(url.host!==host||url.origin!==origin)return false;return authRequired()?origin===process.env.LELLA_PUBLIC_ORIGIN&&url.protocol==='https:':['http://localhost:3000','http://127.0.0.1:3000'].includes(origin);}catch{return false;}}
export function createAppSession(userId:string,email:string){const token=randomBytes(32).toString('hex');const session:AppSession={owner:createHash('sha256').update('lella-user:'+userId).digest('hex'),email,expires:Date.now()+7*86400000};putSecure('app-auth',token,session);return {token,session};}
export function readAppSession(token:string|undefined){if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const session=getSecure<AppSession>('app-auth',token);if(session&&session.expires>Date.now())return session;if(session)removeSecure('app-auth',token);return null;}
export function revokeAppSession(token:string){if(/^[a-f0-9]{64}$/.test(token))removeSecure('app-auth',token);}
export function resolveOwner(token:string|undefined){if(!token||!/^[a-f0-9]{64}$/.test(token))throw Error('Sessione richiesta');if(!authRequired())return token;const session=readAppSession(token);if(!session)throw Error('Accedi di nuovo a Lella.');return session.owner;}
/** Server-only bridge for scheduled work and paired devices. Never expose this token. */
export function internalOwnerSession(owner:string){if(!/^[a-f0-9]{64}$/.test(owner))throw Error('Invalid owner');const token=randomBytes(32).toString('hex');putSecure<AppSession>('app-auth',token,{owner,email:'',expires:Date.now()+300000});return token;}
