# Brief reconciliation — 19 October 2026

This update extends the existing Next.js/Anthropic/Browserbase app. It does not replace working behavior with the brief's mock-data screen. The continuous thread, read-only browser and separate secure input requirements take precedence over contradictory new-chat/manual-control suggestions.

| Brief improvement | Implemented behavior | Boundary |
|---|---|---|
| Agent loop and provider boundary | 15-turn orchestration; shared `LLMClient` interface and Anthropic implementation used by chat and browser worker | OpenAI-compatible adapter is not implemented; existing provider search tools are Anthropic-specific |
| Tool registry/risk | Named policies reject unknown tools, block recursive scheduling and restrict background work to research/drafting/calculation | Native external-send integrations remain unavailable; browser actions use the existing exact approval executor |
| Durable history | Encrypted append-only per-owner threads, merge on reload, offline local copy, persistent private response ledger | Cookie identity is local-only; no account/cross-device sync |
| Files | Owner-scoped generated downloads survive restarts | Text/CSV/JSON/HTML; no fake PDF/XLSX generation |
| Memory | Existing scoped, verbatim durable memories and saved profile retained | No Postgres/pgvector embedding retrieval yet |
| Background work | Encrypted queue, separate worker, typed results delivered to thread, cancellation and crash recovery | Single process/server, one job at a time, read-only tasks; not BullMQ/Redis or a managed queue |
| Routines | Create/pause/delete UI, restricted cron + IANA timezone, deduplicated occurrence, bounded catch-up | Worker must remain running; suppresses exact duplicate output, not semantic duplicates; no push notifications |
| Sandbox | Optional isolated Docker Python runner; no host mounts/network; CPU, memory, process, timeout and output bounds | Docker daemon is not running in current environment; actual container execution remains unverified |
| Browser UX | Compact mobile preview, explicit paused/action-required state, 44px controls; secure form remains beneath | Remote view remains read-only; no new claim of completed transactions |
| Approvals/vault | Existing encrypted saved logins, secure OTP/payment forms and page-bound approval executor preserved | Local key storage, not KMS; generic merchant support cannot guarantee all sites |
| Settings accuracy | Removed stale “no vault” and “no scheduling” explanations | OAuth connectors, identity auth and billing are not configured |

## Hosted mode — December 2026

`LELLA_STORAGE=supabase` (see `DEPLOY.md`): Supabase Auth with email/password and magic link/email code, sealed session cookies, encrypted per-user records in Supabase Postgres with RLS, Vercel Cron for routines, Browserbase-only browser on Vercel, per-user model-call limits. Google/Apple sign-in, pgvector memory and a managed queue are still not implemented.

## Still outstanding, not represented as working features

- Google / Apple sign-in; a privacy policy with the controller's details.
- Postgres/pgvector memory and a managed job queue. These require a database/deployment choice and configuration; this update deliberately does not add unused Prisma/BullMQ scaffolding.
- OAuth Gmail/Calendar/Drive/Slack, user-registered MCP, actual email send with edit/reject approvals. Drafting works without pretending an inbox is connected.
- KMS-wrapped per-user vault keys, provider-supported tokenized card storage and production audit retention.
- Personalized nightly action suggestions and isolated generated React panels. Existing bounded panels remain in place.
- Expo iOS/Android app, native autofill/push/voice, app-store and OAuth redirect configuration. Current mobile experience is the responsive web app.
- Real model/browser end-to-end re-verification after restoring Anthropic API credit. No payment, booking, public post or production deployment was made for testing.

## UI and motion review

Applied existing Operate design tokens. No new animation is warranted for frequently refreshed status and keyboard controls. Reduced-motion therefore remains immediate.

| Before | After | Why |
|---|---|---|
| Square mobile browser consumes most of a phone screen | Preview capped at 190px, expandable read-only view | Keeps the conversation and secure form accessible |
| Browser header could imply activity after it ended | Running, action-required or paused label from real task flags | Avoids implying completion or ongoing work |
| Scheduling settings were explanatory placeholder text | Labelled create/pause/delete controls with error/busy states | Makes the new backend usable |
| Files and evidence disappeared on restart | Owner-scoped encrypted persistence | Follow-ups retain actual evidence and deliverables |

Verification records live in tests/runtime.test.mjs and tests/runtime-ui.mjs; desktop/mobile screenshots are generated in output/playwright. Automated accessibility checks complement, but do not constitute, a complete WCAG audit.

## Verification outcome

- `npm run lint`: passed (TypeScript).
- `npm run build`: passed, production app restarted on 127.0.0.1:3000.
- `npm test`: 69 passed; includes queue persistence, cancellation, crash recovery, DST scheduling, owner isolation, worker-to-thread delivery, browser routing and existing approval checks.
- `node tests/runtime-ui.mjs`: passed at 360px and 1440px. Exercised creation/pause/delete, browser expand/Escape, preview height and horizontal overflow; axe WCAG A/AA rules reported no violations in the routine dialog.
- Screenshots inspected: runtime-360/1440.png and compact-runtime-360/1440.png. Browser content in this fixture is mocked, not a live Browserbase validation.
- Local worker started with `npm run worker`; keep both local processes running. No real routine or external action was created by UI tests.
- Docker daemon unavailable; no actual untrusted code was executed. Anthropic live behavior remains blocked by the previously observed credit exhaustion.

## Latency correction — 19 October 2026

- Preparation accepts a bounded plan in the same call; an active plan is not offered again.
- Identical final-response failures receive only one repair attempt, rather than consuming fifteen model calls. Exhaustion is an explicit failed request, not a fabricated successful answer offering an unverified draft.
- Valid short context-only prose passes through the same reply/grounding/filter validation without another call solely to wrap it in JSON.
- Browser authentication and approval pauses produce their trusted prompt directly, without asking the model to restate the pause.
- Removed obsolete low-level browser instructions; retained the independent worker, evidence and exact-approval gates.
- Live provider inspection found that this model rejects forced `tool_choice: tool`. Both orchestration and browser actions now use supported `auto` mode with the available tool schema. A harmless live arithmetic request succeeded in 5.835 seconds; this is not an end-to-end browser benchmark. Previous exhausted-credit diagnosis no longer describes that successful probe.
- Numeric stage timing logs contain no user messages, prompts or keys.

## CIE request diagnosis — 19 October 2026

- Reproduced the exact request “devo chiedere una nuova carta d'identità”, followed by Milano.
- Preparation schema now restricts classification IDs to the current turn. Service requests are explicitly distinguished from informational questions; a city follow-up preserves the action goal.
- Source validation now explains that private fact sources require observed absolute URLs; user-supplied facts use an empty sources array. Failed unused fetches no longer veto verified alternatives or necessary input questions.
- Browser handoff uses raw user-message text rather than escaped JSON or assistant messages, documents exact-quote constraints, and canonicalizes the observed destination URL.
- Live probe reached browser launch after 9 seconds. Browserbase then rejected creation with HTTP 402: free-plan browser minutes exhausted. No login, appointment or submission occurred; end-to-end service navigation remains unverified until capacity is restored.
- Quota failure now stops immediately with the concrete cause rather than entering navigation/response repair loops. Regression tests cover this termination, source repair guidance and current-turn IDs. 78 tests, typecheck and production build passed.

## Local browser and user handoff — 19 October 2026

- Default execution provider is local headless Chrome (`LELLA_BROWSER_PROVIDER=local`, `LELLA_CHROME_CHANNEL=chrome`). Uses a dedicated Playwright context, never the user's Chrome profile. Browserbase remains opt-in. Local cookies/storage are encrypted via the existing owner-scoped store; session lifetime is one hour.
- Preview frames and pointer/keyboard input are authenticated same-origin POST operations. Manual input is accepted only after explicit takeover, serialized per session, blocked while a worker is active, and never sent through chat/model/journal. Insecure LAN transport cannot carry these operations. On mobile, takeover resizes the page viewport to 360px or wider.
- “Intervieni nel browser” pauses the agent; “Ho finito, continua” returns the saved task ID. Secure login/payment forms also return that ID. The worker reuses the same session and original saved goal, then observes the current page before acting.
- Observed SPID/CIE choice pages and site challenges hand off to the user. Provider choice is not fabricated. Worker screenshots stop while awaiting input. Stale observations after navigation are refreshed before another model action.
- Approvals remain separate; changed checkout content invalidates approval, and repeated/concurrent confirmations do not submit twice. Manual user clicks are the user's own interactions; they are not autonomous agent approval.
- Validation: 81 unit/API tests; typecheck; production build. Real Chrome controlled-site test covers navigation, secure login, OTP, manual input, agent exclusion, owner isolation, same-session/task resume, final approval, receipt, no duplicate submission, encrypted cookie restore. Checkout test separately covers changed total and repeated/concurrent approval.
- Rendered UI test at 1440px and 360px covers actual screenshot click, code entry, Enter and resume, no secret in chat, no horizontal page overflow or JS errors. Screenshots inspected in dark/light themes.
- Real Anthropic + local Chrome CIE run: official service → booking link click → Comune Milano SPID/CIE login at `servizicdm.comune.milano.it/cdmlogin/` → action-required final response in 27 seconds. No personal authentication or appointment submission was performed. Real authenticated SPID/CIE and arbitrary CAPTCHA variants are not claimed as verified; hosted Browserbase takeover is not live-tested while its quota is unavailable.
- Local execution requires Chrome and the Lella server running on this computer. Native iOS/Android apps, cloud hosting, and public authentication are outside this browser change.
