# Lella tool routing

Implemented in the local preview:

- `plan_task` sets a typed intent, 1–10 results and 1–8 requested list-view fields before external tools are exposed. Conversation-only answers need no external calls.
- Server-owned adapter registry resolves native integrations ahead of registered MCP/API adapters. No adapters are registered in this installation. Registration is an extension interface, not a user-facing OAuth/MCP management system.
- Public text uses Anthropic search and fetch. Browser tools require an observed search/page URL plus an eligible task or two recorded failures fetching that exact URL. Model assertions about failed fetches do not count.
- Images cannot escalate to browsers. An image-search provider is not configured, so image requests report that capability as unavailable.
- Browser workers serialize by local owner/site/account and share a six-worker cap. Identical operations or unchanged page state stop on the third occurrence. Task-wide limits bound model turns, searches, fetches, operations and elapsed time.
- Browserbase sessions reuse the existing page while alive. Site/default-account context IDs are stored under `.local/browser-contexts` (ignored by Git, owner-only permissions); Browserbase persists browser state. The local owner cookie lasts 30 days. There is no production user-authentication system or account selector yet.
- Browser execution is shown in one status card, with one short launch line. Remote previews are read-only. Model output should deliver results, not narrated progress.
- Payment authorization utility requires an exact order/revision/total/currency approval or an order-specific prior cap. Changed totals invalidate approval. Trades require fresh approval. No payment executor is wired, so this utility cannot trigger a transaction.

Not implemented / blocked infrastructure:

- OAuth consent/token refresh, user-managed MCP registration, database-backed per-user memory and production identity.
- Encrypted credential vault integration and secure login/OTP/phone-approval forms. Login tools fail closed; users are never asked to put secrets in chat or solve CAPTCHA in the remote view.
- General form completion, checkout execution, an order-confirmation card and one-use server-side approval tokens. There is deliberately no model-callable pay/trade/submit tool.
- A fleet of autonomous per-target reasoning agents; current concurrency applies to independent browser tool workers under one bounded reasoning loop.

Verification: `tests/routing.test.mjs` tests precedence, URL gating, fetch fallback, image exclusion, repeated-operation stops, per-target locks, concurrency and payment authorization policy. These are pure policy tests and incur no API costs. Existing API tests verify local-origin and session-cookie boundaries. Live routing checks are opt-in and incur model/search charges.

## Two-layer browser worker
The chat orchestrator now exposes `run_browser_task` instead of low-level clicks. It supplies an observed start URL, bounded goal/fields/count, user timezone and verbatim known details/rules. A separate model loop sees a redacted screenshot and current interactive-element IDs; one action is executed per iteration and the following observation includes the previous expectation. It has 14 steps, existing repeat guards, and no unrestricted script execution. Same-target workers serialize with a six-target cap. Follow-ups reuse active site sessions, including login redirects. Returned states: completed, question, action_required, blocked. Images must come from the item's observed page.

The executor now supports owner-scoped encrypted login storage, merchant-held payment references, transient secure card entry, page-bound approvals, native/custom controls, and persisted task checkpoints. Active Browserbase sessions reconnect after server restart; expired sessions use stored contexts and checkpoint URLs. Password/OTP/card values stay outside model context. Payment submission is single-attempt; changed pages expire approval, uncertain outcomes require order-history verification. Passkeys and provider-specific phone challenges remain subject to the site’s supported authentication flow. No software can guarantee completion on every third-party website or CAPTCHA.


### Local storage and verification
Encrypted records use AES-256-GCM, owner/name authenticated data, atomic writes, and 0600 files under `.local/secure`. The local key must be protected separately from exported ciphertext backups; this is a single-machine preview vault, not a managed multi-tenant KMS. OTP and CVV are not saved. Payment references identify methods held by the merchant; PAN/CVV entry is transient, never retained as a card vault. Approval records persist executing/uncertain status before a click and refuse replays. Live-session expiry does not erase task checkpoints or merchant contexts. The HTTP phone proxy marks insecure transport so secret and approval endpoints fail closed; HTTPS is still required for phone use.
