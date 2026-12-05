import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
/**
 * Hosted (Vercel) sessions are sealed, server-verified cookies: AES-256-GCM with a
 * server-only secret, so a client can neither read nor forge the owner or user ID.
 * The local preview keeps its file-backed session store.
 */
export type TokenSession={owner:string;userId:string;email:string;expires:number;internal?:boolean};
export const hostedStorage=()=>process.env.LELLA_STORAGE==='supabase';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function key(){const secret=process.env.LELLA_SESSION_SECRET;if(!secret||secret.length<32)throw Error('LELLA_SESSION_SECRET is not configured');return createHash('sha256').update('lella-session:v1:'+secret).digest();}
export function ownerForUser(userId:string){return createHash('sha256').update('lella-user:'+userId).digest('hex');}
export function sealSession(session:TokenSession){
 const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),nonce);cipher.setAAD(Buffer.from('lella-session'));
 const body=Buffer.concat([cipher.update(JSON.stringify(session)),cipher.final()]);
 return 'v1.'+Buffer.concat([nonce,cipher.getAuthTag(),body]).toString('base64url');
}
export function openSession(token:string|undefined|null):TokenSession|null{
 if(!token||!token.startsWith('v1.')||token.length>2048)return null;
 try{
  const raw=Buffer.from(token.slice(3),'base64url');if(raw.length<29)return null;
  const decipher=createDecipheriv('aes-256-gcm',key(),raw.subarray(0,12));decipher.setAAD(Buffer.from('lella-session'));decipher.setAuthTag(raw.subarray(12,28));
  const value=JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)),decipher.final()]).toString()) as TokenSession;
  if(!value||typeof value.expires!=='number'||value.expires<=Date.now())return null;
  if(!/^[a-f0-9]{64}$/.test(value.owner)||!UUID.test(value.userId)||typeof value.email!=='string')return null;
  return value;
 }catch{return null;}
}
