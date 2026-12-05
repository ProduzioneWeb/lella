import {createHash,randomBytes} from 'node:crypto';
import {getSecure,putSecure,removeSecure} from '../agent/secure-store';
import {hostedStorage,openSession,ownerForUser,sealSession} from './session-token';
import {storeContext} from './request-store';
export type AppSession={owner:string;email:string;expires:number};
const SESSION_MS=7*86400000;
export function authRequired(){return process.env.LELLA_AUTH_REQUIRED==='true'||!!process.env.LELLA_PUBLIC_ORIGIN;}
export function allowedOrigin(origin:string|null,host:string|null){if(!origin||!host)return false;try{const url=new URL(origin);if(url.host!==host||url.origin!==origin)return false;return authRequired()?origin===process.env.LELLA_PUBLIC_ORIGIN&&url.protocol==='https:':['http://localhost:3000','http://127.0.0.1:3000'].includes(origin);}catch{return false;}}
/** Hosted: a sealed cookie bound to the verified Supabase user. Local: a file-backed token. */
export function createAppSession(userId:string,email:string){
 if(hostedStorage()){const session={owner:ownerForUser(userId),userId,email,expires:Date.now()+SESSION_MS};return {token:sealSession(session),session:{owner:session.owner,email,expires:session.expires} as AppSession};}
 const token=randomBytes(32).toString('hex');const session:AppSession={owner:createHash('sha256').update('lella-user:'+userId).digest('hex'),email,expires:Date.now()+SESSION_MS};putSecure('app-auth',token,session);return {token,session};
}
export function readAppSession(token:string|undefined):AppSession|null{
 if(hostedStorage()){const session=openSession(token);return session?{owner:session.owner,email:session.email,expires:session.expires}:null;}
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;const session=getSecure<AppSession>('app-auth',token);if(session&&session.expires>Date.now())return session;if(session)removeSecure('app-auth',token);return null;
}
/** Hosted sessions are stateless: logout clears the cookie and short internal tokens expire. */
export function revokeAppSession(token:string){if(hostedStorage())return;if(/^[a-f0-9]{64}$/.test(token))removeSecure('app-auth',token);}
export function resolveOwner(token:string|undefined){
 if(hostedStorage()){if(!authRequired())throw Error('Configurazione non valida');const session=openSession(token);if(!session)throw Error('Accedi di nuovo a Lella.');return session.owner;}
 if(!token||!/^[a-f0-9]{64}$/.test(token))throw Error('Sessione richiesta');if(!authRequired())return token;const session=readAppSession(token);if(!session)throw Error('Accedi di nuovo a Lella.');return session.owner;
}
/** Server-only bridge for scheduled work and paired devices. Never expose this token. */
export function internalOwnerSession(owner:string){
 if(!/^[a-f0-9]{64}$/.test(owner))throw Error('Invalid owner');
 if(hostedStorage()){const ctx=storeContext(),userId=ctx?.ownerUsers.get(owner)??ctx?.userId;if(!userId)throw Error('Unknown owner');return sealSession({owner,userId,email:'',expires:Date.now()+300000,internal:true});}
 const token=randomBytes(32).toString('hex');putSecure<AppSession>('app-auth',token,{owner,email:'',expires:Date.now()+300000});return token;
}
