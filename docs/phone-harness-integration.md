# Phone Harness inside Lella

Inspected upstream commit: 4bebff105af853215fb74c958c2c5e78bc275be2.
The server implements the HTTPS remote-control contract in upstream
`src/phone_harness/remote.py`: POST `/op` with `{op, kw}`, Bearer authentication,
`screen.capture` returning PNG base64 and bounds, and input operations.

## Implemented

- Chat tool `open_phone_session` attaches an already provisioned cloud control grant.
- Real provider observation must succeed before publishing the existing BrowserPanel.
- Phone screenshots render inside the existing compact/expanded browser card.
- Manual taps, scrolling, keys and text travel through authenticated Lella endpoints.
- Owner-scoped encrypted grants; cross-owner and concurrent cross-chat access rejected.
- Takeover/resume gate, serialized inputs, expiry checks, provider errors without secrets.
- No model receives the grant or manually entered text. No arbitrary Python execution.

This is an embedded remote-control integration, not an autonomous phone task engine.
The model cannot tap/type through this adapter. It cannot inspect or verify task results
from the phone yet. The card remains available for user control. No paid device is
created automatically. Closing the card disconnects Lella; it does NOT stop the provider's
cloud lease. Stop that lease in Phone Harness to avoid continued provider charges.

## Required external setup

A Phone Harness Cloud account and running phone that exposes an HTTPS **control**
grant are required. An ADB-only Android lease is not supported by this adapter.
The control endpoint must currently be on a `*.phone-harness.com` host.

Administrator provisioning uses two private mode-0600 files:
1. The authenticated Lella owner's identifier (not a display name).
2. JSON `{ "url": "https://...phone-harness.com/...", "token": "...", "expires": 0 }`,
   where expires is the grant's actual expiration as Unix milliseconds, in the future.

Run `node scripts/connect-phone-harness.mjs <owner-file> <grant-file>`.
Do not paste credentials into chat or commit those files. Remove the temporary files
once the grant is stored. There is no consumer-facing account-connection UI yet.

Then ask Lella to open the connected Phone Harness phone. It should emit a browser
card only after the cloud responds. Expand/take control to interact within Lella.
No external app window is opened by this integration.

## Verification status

Contract fixtures verify grant validation, credentials remaining server-side, ownership,
thread isolation, persistent card identity, coordinate translation, manual input gating,
resume and expiry. These are fixtures, not evidence of a live provider session.
No account/configuration was found locally; live cloud verification remains blocked.

Application validation: all 196 tests and the production build pass. The card was
rendered with an explicitly labeled fixture at 1440px and 360px, including expanded
takeover. Portrait fitting was corrected after visual inspection. Lella was restarted.

## API-key entry
Account collegati now includes a Phone Harness key field. `/api/phone-harness/key`
stores it per owner in the existing encrypted secure store and returns only saved status.
The field supports masking/reveal, replacement and removal. It never reads the stored
key back into the browser, chat or model. This stores configuration only: provider key
validation, cloud provisioning and obtaining a control grant remain separate work.
Verified real local save/reload/remove with a disposable key at 1440 and 360 px;
production build, typecheck and 196 tests pass. No paid phone was started.

## Cloud-key connection — 3 November 2026
The saved key now authenticates GET /me and GET /sessions on the fixed official API.
Live account check succeeded: can_rent=true; saved and temporary Android emulator
options; no active session. No cloud session was started or billed by this check.
`open_phone_session` now discovers one active session and retrieves its control grant
server-side, without asking the user to copy tokens. Multiple sessions fail closed.

Android support now reuses the pinned upstream Android backend under
vendor/phone-harness (MIT license and commit recorded there). A JSON/stdin bridge
pins all commands to the server-issued cloud serial; it never discovers the user's
local phone. Fixed allowlisted operations support the existing embedded preview and
manual controls. Python 3 and adb must be on the server PATH. An ADB grant host must
currently end in .phone-harness.com. Other provider host formats require validation
before enabling them. iPhone HTTPS support remains intact.

Autonomous phone task execution is still NOT enabled. This work connects the key
and both transport types; it does not add a model action loop, secure field extraction
for native apps, or a phone purchase/submission approval mechanism. No task may be
reported completed from opening a phone card alone. Cloud sessions are started/stopped
in the provider dashboard; closing Lella's card does not terminate billing.

Validation: production build/typecheck; 198 regression tests plus one isolated Python
bridge test pass. The bridge test substitutes ADB, so live screen/input verification
remains pending a running phone and the user's test-credit approval.
