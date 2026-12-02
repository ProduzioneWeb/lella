# Feature completion audit — 8 November 2026

This records observed results, not universal website compatibility or production readiness.

## Implemented in this pass

- Authentication detects Italian SMS confirmation labels and compound autocomplete tokens. Read-only fields are excluded from secret-entry challenges.
- Added actual browser login → OTP → verified destination regression with same task/session, ownership checks, cleared request values and replay rejection.
- Unified test origin configuration and added `npm run verify:core` (`-- --openbot` includes the self-hosted runtime). Results are written to `output/verification/core-latest.json`. These tests make no paid model calls and use synthetic transactions.
- Corrected stale payment acceptance expectations: card values go directly into the merchant browser; the Lella card-collection API remains disabled. The fixture checks that disabled endpoint, then verifies the approval gate and exactly one receipt-confirmed transaction.
- Excluded local verification build directories from Git.

## Verified

- 230 regression tests passed against the current application.
- TypeScript check and production build passed.
- Browser controls: native/custom dropdowns, radio/checkbox, date grid, iframe selection and stale-control rejection.
- OpenBot: isolated computer, CDP reconnect, preview, takeover blocks the agent, resume and persistent cookie after restart.
- Personal-form UI: details → explicit SMS request → separate OTP → same task, desktop/mobile; no final submission.
- Authentication: login → OTP → destination evidence, ownership and replay protections.
- Synthetic flight/train/hotel/event checkouts: review, approval, changed-state rejection, one submission and booking reference.
- Real OpenAI voice WebRTC connection with synthetic microphone; mute/hang-up. Desktop/mobile startup and error recovery.
- Managed read-only PosteID research: 11 browser operations; three official public resources compared, no authentication or submission. Provider output: `/tmp/lella-managed-acceptance-result.json`.

## External activation and remaining verification

- Gmail/Calendar require `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, which are missing. Register the callback at `http://127.0.0.1:3000/api/connections/callback` for local testing; production needs the chosen HTTPS domain and matching authorized callback. Configure credentials server-side, never in chat. Real OAuth/send/calendar checks remain pending.
- Public multi-user deployment lacks Supabase public configuration and the chosen HTTPS domain. Local success is not a public launch.
- Government applications require the user's actual portal authentication, required documents and a specific application. No real application was submitted in this pass.
- Real purchases/bookings require a specific item/itinerary, account, price limit and final approval. Synthetic checkout success is not a completed purchase.
- SPID/CIE/passkeys/hardware-dependent sign-in may require user participation and compatible device access. A cloud Linux browser cannot promise local hardware credentials.
- Voice recognition and task delegation using actual human speech remain unverified.
- Full visual conformity to the supplied design has not been audited in this backend/acceptance pass.

## Final UI and consolidated check

- All eight `verify:core --openbot` groups passed, including the 230 regression tests.
- Fixed a real mobile modal-priority bug: Home no longer opens over an existing secure form at the responsive breakpoint.
- Four-or-more-field personal forms now reuse the existing compact layout. Desktop 1440 and mobile 360 screenshots were inspected; submit remains visible, labels/values fit, DOM/tab order is unchanged. No new motion was introduced.
- Read-only PosteID acceptance also passed through the actual chat interface: routing, progress, source permission cards, final response and three source links rendered. The hosted provider supplied no screenshot in this run; the card explicitly reports that limitation instead of showing a fake image. OpenBot preview is separately verified.
- Real voice test uses a synthetic microphone and proves connection/mute/hang-up, not speech quality.
