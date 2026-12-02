import {randomBytes,timingSafeEqual} from 'node:crypto';
import {getSecure,putSecure,removeSecure} from '../agent/secure-store';

// This module never accepts card numbers, CVCs, passwords or OTPs. Collection is
// performed by VGS hosted fields; the inbound route must redact before forwarding.
const storageKey='payment-vault-v1';
const consentVersion='save-card-v1';
type Capture={id:string;expires:number;environment:'sandbox'|'live';vaultId:string;used?:boolean};
type Card={id:string;numberAlias:string;expiryAlias:string;holderAlias:string;vaultId:string;environment:'sandbox'|'live';created:number;consentVersion:string};
type Wallet={capture?:Capture;cards:Card[]};
const wallet=(owner:string):Wallet=>getSecure<Wallet>(owner,storageKey)||{cards:[]};
function publicOrigin(){try{const u=new URL(process.env.LELLA_PUBLIC_ORIGIN||'');return u.protocol==='https:'&&u.origin===process.env.LELLA_PUBLIC_ORIGIN&&!u.username&&!u.password?u.origin:null;}catch{return null;}}
export function vaultStatus(){
 const missing:string[]=[];
 if(process.env.LELLA_PAYMENT_VAULT!=='vgs')missing.push('LELLA_PAYMENT_VAULT=vgs');
 if(!publicOrigin())missing.push('LELLA_PUBLIC_ORIGIN (HTTPS origin)');
 if(!/^tnt[a-zA-Z0-9]{4,80}$/.test(process.env.VGS_VAULT_ID||''))missing.push('VGS_VAULT_ID');
 if(!['sandbox','live'].includes(process.env.VGS_ENVIRONMENT||''))missing.push('VGS_ENVIRONMENT');
 if(!/^[a-zA-Z0-9-]{8,100}$/.test(process.env.VGS_INBOUND_ROUTE_ID||''))missing.push('VGS_INBOUND_ROUTE_ID');
 if(!/^[a-f0-9]{64}$/.test(process.env.VGS_CALLBACK_SECRET||''))missing.push('VGS_CALLBACK_SECRET (32 random bytes, hex)');
 return {provider:'vgs' as const,configured:missing.length===0,missing,checkoutEnabled:false as const};
}
function config(){if(!vaultStatus().configured)throw Error('Payment vault is not configured');return {vaultId:process.env.VGS_VAULT_ID!,environment:process.env.VGS_ENVIRONMENT as 'sandbox'|'live',routeId:process.env.VGS_INBOUND_ROUTE_ID!};}
export function beginCardCapture(owner:string,consent:unknown){
 const settings=config();if(consent!==true)throw Error('Explicit save-card consent required');
 const current=wallet(owner);if(current.cards.length>=10)throw Error('Saved card limit reached');
 const capture:Capture={id:randomBytes(32).toString('hex'),expires:Date.now()+10*60000,vaultId:settings.vaultId,environment:settings.environment};
 // One active capture per owner. A new one invalidates the previous intent.
 if(current.capture)removeSecure('payment-capture',current.capture.id);
 current.capture=capture;putSecure(owner,storageKey,current);
 putSecure('payment-capture',capture.id,{owner,expires:capture.expires});
 return {intent:capture.id,expires:capture.expires,consentVersion,...settings,path:'/api/payments/vault/callback'};
}
export function validVaultCallback(secret:string|null){
 const expected=process.env.VGS_CALLBACK_SECRET||'';
 if(!vaultStatus().configured||!secret||secret.length!==expected.length)return false;
 return timingSafeEqual(Buffer.from(secret),Buffer.from(expected));
}
function alias(value:unknown,environment:Capture['environment']){
 // VGS inbound route must use the opaque, non-format-preserving alias format.
 if(typeof value!=='string'||!new RegExp('^tok_'+environment+'_[a-zA-Z0-9]{12,200}$').test(value))throw Error('Invalid vault response');
 return value;
}
export function completeCardCapture(body:Record<string,unknown>){
 const settings=config();
 if(Object.keys(body).some(k=>!['intent','card_number','card_expiry','card_holder'].includes(k)))throw Error('Invalid vault response');
 if(typeof body.intent!=='string'||!/^[a-f0-9]{64}$/.test(body.intent))throw Error('Invalid capture intent');
 const ref=getSecure<{owner:string;expires:number}>('payment-capture',body.intent);
 if(!ref||ref.expires<=Date.now())throw Error('Capture intent expired');
 const current=wallet(ref.owner),capture=current.capture;
 if(!capture||capture.id!==body.intent||capture.used||capture.expires<=Date.now()||capture.environment!==settings.environment||capture.vaultId!==settings.vaultId)throw Error('Capture intent unavailable');
 const card:Card={id:randomBytes(16).toString('hex'),numberAlias:alias(body.card_number,capture.environment),expiryAlias:alias(body.card_expiry,capture.environment),holderAlias:alias(body.card_holder,capture.environment),environment:capture.environment,vaultId:capture.vaultId,created:Date.now(),consentVersion};
 if(current.cards.length>=10)throw Error('Saved card limit reached');
 // One synchronous encrypted write commits consumption and card together. This
 // filesystem store is single-process; use a DB transaction before scaling out.
 current.capture={...capture,used:true};current.cards.push(card);putSecure(ref.owner,storageKey,current);removeSecure('payment-capture',capture.id);
 return {saved:true,id:card.id};
}
export function listSavedCards(owner:string){return wallet(owner).cards.map(({id,created,environment})=>({id,created,environment,checkoutEnabled:false as const}));}
export function forgetSavedCard(owner:string,id:unknown){if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))throw Error('Invalid card identifier');const current=wallet(owner),cards=current.cards.filter(c=>c.id!==id);const deleted=cards.length!==current.cards.length;putSecure(owner,storageKey,{...current,cards});return {deleted,scope:'Lella reference only; provider retention is managed separately'};}
export function cancelCardCapture(owner:string){const current=wallet(owner);if(current.capture)removeSecure('payment-capture',current.capture.id);delete current.capture;putSecure(owner,storageKey,current);return {cancelled:true};}
