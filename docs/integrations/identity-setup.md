# SPID/CIE and IT Wallet preparation

Status: disabled, as requested. Installing an SDK is not provider registration or delegated access to another website.

## Required operator setup

- Choose Lella's legal service-provider/relying-party role and the official onboarding environment.
- Supply a public HTTPS entity ID and registered HTTPS callback URL.
- Obtain the applicable federation trust anchor configuration and onboarding trust marks.
- Provision signing/encryption keys in a managed keystore; provide references, never keys in chat or the repository.
- Agree the minimum identity claims/credential presentation policy, retention policy, and supported specification version.
- Complete provider conformance and acceptance checks before enabling production.

## Prepared code

`lib/integrations/identity.ts` validates configuration readiness and gates the installed PagoPA OpenID4VP request helper. The official federation and utility packages are installed. No public login callback is exposed.

Server settings (all disabled/unset by default):

```
LELLA_IT_WALLET_ENABLED=false
LELLA_IDENTITY_ONBOARDING_COMPLETE=false
LELLA_IDENTITY_ENTITY_ID=
LELLA_IDENTITY_CALLBACK_URL=
LELLA_IDENTITY_TRUST_ANCHOR=
LELLA_IDENTITY_SIGNING_KEY_REF=
LELLA_IDENTITY_TRUST_MARK_REF=
```

A deployment must still implement owner-bound single-use state/nonce/PKCE records, signed request configuration, validated federation trust chains and trust marks, cryptographic callbacks, expiration/replay checks, audience/issuer checks, callback error handling and key rotation. Configuration readiness alone does not establish any of these guarantees.

## SPID SDK review

Reviewed `italia/spid-cie-oidc-nodejs`, published package `spid-cie-oidc@0.5.0`. Its configuration expects `client_id`, `redirect_uris`, trust anchors, identity providers, trust marks, public/private JWKs and provider claim policies. Installation exposed unpatched `undici` and `uuid` dependency advisories; it was removed from the runtime. A maintained/patched implementation or reviewed upstream upgrade is needed before exposing authentication routes.

Official references:
- https://github.com/italia/spid-cie-oidc-nodejs
- https://github.com/pagopa/io-wallet-sdk

The existing browser secure-entry flow remains separate: it authenticates the user with the website they are visiting, and does not impersonate an identity provider.
