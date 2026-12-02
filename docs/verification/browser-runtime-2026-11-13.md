# Browser runtime recovery — 13 November 2026

The reported Amazon cart request failed before browser execution. Its owner-scoped
task journal showed an interrupted task with zero model calls/actions in the browser
worker and no new computer session. Colima was stopped, and the configured OpenBot
supervisor on localhost:4312 was unavailable. The chat layer subsequently replaced
the infrastructure failure with a generic navigation failure.

## Change

OpenBot transport and CDP connection outages now raise `BrowserRuntimeUnavailable`.
The chat route treats this as terminal for that turn, returns the safe
`browser_runtime_unavailable` code/message, and makes no further model repair calls.
Endpoint validation, owner isolation, authentication and purchase approvals remain
unchanged. Retry remains explicit; this does not automatically submit an order.

Restarted the existing Colima instance. During verification, host disk exhaustion
caused Docker I/O errors. Removed unused generated Next verification builds and
temporary REA tool installations, then restarted Colima. No user data, application
database or browser profile volumes were deleted. About 2.4 GiB remained free at
the final check. Colima must remain running for this local browser provider.

## Verification

- `npm test`: 268 passed, zero failed (localhost access enabled).
- `npm run lint`: passed.
- Isolated production build: passed; generated build directory removed afterward.
- New regression exercises the actual chat route: offline checkout preparation
  stops after the worker error, with no third model call or approval event.
- `node scripts/verify-openbot.mjs`: passed after storage recovery; real desktop
  selection, CDP reconnection, preview, takeover exclusion, resume and persistent
  cookie after computer stop/start. Updated the fixture to use an intercepted
  HTTPS document rather than `about:blank`, matching the resume readiness guard.
- Fresh signed-out OpenBot computer opened
  `https://www.amazon.it/gp/cart/view.html`: HTTP 200, title
  `Amazon.it Shopping Basket`, sign-in present, no detected CAPTCHA/access challenge.
- Preview `/app`: HTTP 200; empty chat request: HTTP 400 without a model call.

These checks used no paid model requests, real account credentials or purchases.
The signed-in Amazon basket and checkout were not tested; the public-page check
does not establish end-to-end purchase success.

## Follow-up: checkout continuation routed to context-only chat

The 16:57 UTC retry was recorded as answered with the unsupported claim that
browser control was unavailable. The saved Amazon job remained interrupted at
16:30 UTC: the retry did not reach the worker. Inspection found that continuation
tool exposure depended on a government-procedure intent helper, which missed
“I want to proceed with my Amazon order…”. Plain-text context responses also
bypassed the typed-delivery execution gate.

- Added service-independent explicit continuation detection for open tasks.
- Normalized plain-text context replies through the existing delivery gates.
- Preserved same-thread task lookup, cancellation/completion exclusions,
  worker budget controls and exact purchase approvals.
- Normalized typographic apostrophes when detecting unattempted browser refusals.
- Route regressions use the user's phrasing, a context-only model plan and plain,
  typed and question-shaped refusals. Each must expose and invoke the saved worker
  before delivering its authentication handoff. Model and worker responses are
  fixtures; these tests do not establish real Amazon checkout success.
- Negative route tests cover other-thread, completed and cancelled tasks.
- Final suite: 275/275 passing; typecheck and isolated production build passed.
- Live preview responds; empty POST /api/chat returns expected HTTP 400 without
  any model call. OpenBot supervisor remains running. No order was placed.

The old successful response remains in the idempotency ledger. A new user message
creates a fresh turn; replaying its original request ID correctly returns its
stored answer rather than executing an order twice.
