import type {CreateAuthorizationRequestOptionsV1_4} from '@pagopa/io-wallet-oid4vp';
/** Server-only onboarding gate. Never accept these settings from chat or request bodies. */
export function identityReadiness(env:NodeJS.ProcessEnv=process.env){
 const required=['LELLA_IDENTITY_ENTITY_ID','LELLA_IDENTITY_CALLBACK_URL','LELLA_IDENTITY_TRUST_ANCHOR','LELLA_IDENTITY_SIGNING_KEY_REF','LELLA_IDENTITY_TRUST_MARK_REF'];
 const missing=required.filter(key=>!env[key]);
 const invalid=required.filter(key=>/URL|ENTITY_ID|TRUST_ANCHOR/.test(key)&&env[key]).filter(key=>{try{const u=new URL(env[key]!);return u.protocol!=='https:'||!!u.username||!!u.password||u.hostname==='localhost'||u.hostname==='127.0.0.1';}catch{return true;}});
 return {walletEnabled:env.LELLA_IT_WALLET_ENABLED==='true'&&env.LELLA_IDENTITY_ONBOARDING_COMPLETE==='true'&&!missing.length&&!invalid.length,spidEnabled:false,missing,invalid,spidBlocker:'The reviewed spid-cie-oidc 0.5.0 SDK has unpatched dependency advisories. Production SPID/CIE also requires federation onboarding and a reviewed callback implementation.'};
}
export async function createWalletAuthorizationRequest(options:CreateAuthorizationRequestOptionsV1_4){
 if(!identityReadiness().walletEnabled)throw Error('IT Wallet integration is disabled pending provider onboarding and server configuration');
 const sdk=await import('@pagopa/io-wallet-oid4vp');return sdk.createAuthorizationRequest(options);
}
// No public authentication route is exposed until state/nonce storage, callbacks,
// trust-chain validation, key rotation and provider acceptance are implemented and tested.
