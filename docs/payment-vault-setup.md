# Optional VGS card vault preparation

Status: adapter and guarded API implemented; **not activated or live-tested**. No VGS account exists yet and no public Lella domain is chosen. No card was collected or payment executed. The existing merchant payment bubble is unchanged. The optional hosted-fields adapter is deliberately not mounted in the wallet until the provider route is configured and sandbox acceptance passes.

## What this integration does

`lib/payments/collect-client.ts` loads the pinned VGS Collect 4.0.1 script with its published integrity hash. VGS iframes collect cardholder name, number and expiry. The VGS inbound proxy replaces these values with opaque aliases before forwarding to Lella. No CVC field is collected or stored. No card data enters chat, browser-worker context or an LLM tool.

`POST /api/payments/vault` starts a ten-minute capture after an authenticated user explicitly consents. A new capture invalidates the previous one. The provider callback consumes that intent once and stores encrypted aliases for that owner. `GET` returns only reference IDs, creation dates and sandbox/live environment. No aliases or raw data are returned. The adapter does not display a last-four label because this implementation has not verified provider-derived metadata; it must not invent one.

There is no charge, reveal, automatic browser-fill or outbound payment endpoint. A saved vault alias cannot simply be pasted into arbitrary merchant card fields. Existing consequential-action approval checks remain in force. Adding a supported payment destination requires a separately scoped outbound integration and final user approval at execution time.

## Setup required

1. Choose a public HTTPS origin and configure Lella account authentication. Set up persistent encrypted storage and protect/back up its encryption key. This filesystem implementation supports one server process; migrate captures/cards to transactional database storage before multiple workers or replicas serve these endpoints.
2. Create your own VGS account and sandbox vault. Confirm pricing and your compliance responsibilities with VGS before activation. This code does not create accounts, buy plans or add credits.
3. Configure a dedicated **inbound** VGS route to `https://YOUR-DOMAIN/api/payments/vault/callback`, POST JSON only. Allow collection only from your exact Lella origin. Do not use a wildcard origin. Set its upstream host to your Lella server; do not forward to arbitrary URLs.
4. Redact all three JSON fields `card_number`, `card_expiry`, `card_holder`, using opaque non-format-preserving aliases with the `tok_sandbox_…` format in sandbox (`tok_live_…` in live). Leave `intent` unchanged. No CVC or other fields belong in this route. Do not deploy a pass-through/default route. Configure request-body logging off in the proxy, ingress, application/APM and error tracking; never echo request bodies on errors. Validate redaction in the VGS sandbox before connecting the UI. Backend rejection is defense in depth and cannot undo raw data reaching an incorrectly configured upstream.
5. Generate 32 random bytes as hexadecimal locally. Set `VGS_CALLBACK_SECRET` on Lella and configure the VGS route to **overwrite** `x-lella-vault-secret` with that same secret on upstream requests. Never expose it in Collect options, browser bundles, public environment variables or logs. This authenticates the dedicated route; it is not a VGS-signed webhook. Restrict upstream access further to your provider route/network where supported.
6. Set these server-only values, then restart Lella:

```dotenv
LELLA_PAYMENT_VAULT=vgs
LELLA_PUBLIC_ORIGIN=https://YOUR-DOMAIN
VGS_VAULT_ID=tntYOURVAULT
VGS_ENVIRONMENT=sandbox
VGS_INBOUND_ROUTE_ID=YOUR-DEDICATED-INBOUND-ROUTE-ID
VGS_CALLBACK_SECRET=YOUR-64-HEX-CHARACTER-SECRET
```

7. In the explicit add-card flow, call `createVaultCapture(true)` only after the save consent. Pass the result and three empty element selectors to `mountVaultFields`. Disable Save until the hosted fields report valid; call `save()` on user action and `dispose()` on close. POST `{ "action": "cancel" }` when abandoning a capture. The helper is the integration seam, not an already exposed user-facing button. Keep direct merchant entry separate.
8. Verify with VGS-published sandbox test data only: hosted fields load; Lella receives aliases only; the callback returns `saved:true`; wallet GET shows the new reference; a second callback is rejected; another account cannot see or remove it; expired/cancelled captures fail. Check network requests and all logs for raw data without recording real card data. Unit tests use synthetic aliases and do not validate the provider.
9. `action:forget` with a reference ID removes that reference in Lella only. Configure provider-side retention/deletion and exercise it before offering real-user storage. Revoking Lella references does not delete VGS data or merchant-held methods. Live launch also requires a payment-page security review, consent/account-erasure lifecycle and provider acceptance. Keep the feature disabled until those are completed.

## Boundaries and verification

- `LELLA_PAYMENT_VAULT` unset disables capture. Missing config returns a 503, never a fake save.
- Provider credentials and callback secret stay server-side. Collect needs only the vault ID, environment, inbound route ID and short-lived intent.
- Unknown fields, raw-looking values, wrong alias environment, stale captures and callback replay are rejected without echoing the payload.
- No account cookies are forwarded through VGS; the intent resolves the account on the server.
- Never automatically retry an uncertain save; query the authenticated wallet first. This flow never executes a purchase.
- Run `node --test tests/payment-vault.test.mjs` and `npm run lint` locally. A passing synthetic test is not PCI certification or evidence of a live merchant integration.

Official references reviewed 11 November 2026: [Collect integration and pinned script](https://docs.verygoodsecurity.com/vault/developer-tools/vgs-collect/js/integration), [Collect API](https://docs.verygoodsecurity.com/vault/developer-tools/vgs-collect/js/reference-documentation), [HTTP proxy](https://docs.verygoodsecurity.com/vault/http-proxy), [PSP token provisioning](https://docs.verygoodsecurity.com/agentic-commerce/provisioning-psp-tokens-for-payments). The adapter uses the supported `create`/`field`/`submit` interface in 4.0.1. Its SHA384 was checked against both the downloaded CDN file and the [official release checksum table](https://docs.verygoodsecurity.com/vault/developer-tools/vgs-collect/js/changelog). The integration page’s older sample mismatches its script version and hash; do not copy that sample unchanged. Revalidate the SDK and sandbox route before upgrading.
