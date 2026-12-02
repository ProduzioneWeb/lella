# OpenAI browser execution in Lella

Implementation branch: `codex/openai-browser-agent-implementation`. No deployment, merge, real payment, booking, or message submission performed. Existing source files were untracked before this work; no unrelated files were committed or removed.

## Architecture and decision

The Next.js chat route remains the Anthropic-powered orchestrator. `run_browser_task` delegates to the existing observed-control executor. The new provider adapter can use OpenAI Responses function calling for the next bounded action. It exposes no shell, arbitrary JavaScript, filesystem, or raw coordinate tool to the model. The app validates observed controls, supplied values and approvals before executing. It then obtains a fresh observation. Browser Use and Stagehand remain legacy supplemental observers; the OpenAI path does not invoke those extra model services or switch executors.

Official sources checked on 24 October 2026:
- [Hosted Agents API browser](https://developers.openai.com/api/docs/guides/agents-api/tools/computer-use)
- [Application-controlled computer use](https://developers.openai.com/api/docs/guides/tools-computer-use)
- [Custom UI function tools and driver recipes](https://developers.openai.com/api/docs/guides/tools-computer-use-integration)
- [Agents API sessions](https://developers.openai.com/api/docs/guides/agents-api/sessions/manage)
- [Observability](https://developers.openai.com/api/docs/guides/agents-api/observability)
- [Errors and recovery](https://developers.openai.com/api/docs/guides/agents-api/errors)

| Mandatory capability | Hosted documentation evidence | Choice here |
|---|---|---|
| Preview in same browser | Activity screenshots documented; not a guarantee of arbitrary interactive takeover | Existing local browser preview and input transport |
| Approval before each consequential action | Origin access approvals documented; insufficient evidence for intercepting every binding action with Lella's payload check | Existing code-enforced control/approval boundary |
| Existing private cards | Hosted login fields/codes documented, limited submitted fields; arbitrary personal/payment cards not confirmed; passkeys/QR not generally supported | Owner/task/session/origin/field-bound app-side entry |
| Same session after interruption | Hosted session IDs and retrieval documented | Persist task plus original browser reference; reconnect only that instance |

This is a supported **Responses custom UI tools** integration, not a claim that an OpenAI-hosted Agents browser has been activated. The hosted route was not selected because all mandatory capabilities could not be established from the documentation. The application-controlled route is explicitly supported by the custom UI tools guide.

## Runtime, persistence and isolation

- Encrypted owner-scoped task journal links thread ID, task ID, browser key, provider, status, outcome, progress and budget. States include queued, running, waiting_for_input, waiting_for_authentication, waiting_for_approval, completed, failed and cancelled.
- Each task receives its own browser key. The scheduler serializes same-owner/same-site work. An in-process active set prevents stale persisted running records from being confused with live work. Cancelled state wins over late checkpoints.
- On disconnect/abort, checkpoint and stop. A later explicit resume observes the existing page. On process interruption, persisted running work becomes interrupted. No automatic replay of a pending action.
- Local reattachment uses the original encrypted CDP endpoint and browser context ID. It preserves the page, cookies and pause state. CDP's default-context cookie facade is corrected using the saved context ID. A missing/closed/expired browser is a blocker, never a replacement homepage. Older saved local sessions without this metadata cannot be safely reattached.
- Browserbase reattachment uses its running session ID. Its existing TTL still applies. This path was not live-tested in this change.
- Termination records cancelled and closes the task's browser; local Chrome gets an explicit Browser.close command. Existing timers release idle sessions. Dead processes may leave resources until provider TTL/process cleanup; this is not a distributed lease service.
- This runtime requires one long-lived Node process, writable persistent secure storage, and Chrome (or configured Browserbase). The file journal and in-memory locks/challenges are **not multi-process or serverless durable infrastructure**. Do not deploy multiple workers over the same file store. A restart invalidates pending private forms; reopen a fresh card. Local Chrome may exit with its launching process, in which case recovery correctly refuses to recreate it. Browser reattachment is verified while Chrome survives, not across a full host reboot.

## Private inputs and approvals

Private cards retain the existing layout. Challenges bind owner, task, session ID, current URL, origin, requested field semantics and form action. Stale/moved/disabled fields fail before entry. Personal details expire after five minutes; OTP, credentials and payment requests after two. Requests are consumed once. OTP and credential values are not persisted in the journal, chat, analytics or general logs. Authentication clears inputs after the submit attempt. Personal-form OTP may remain transiently in the destination form if that site still needs it for a later submission; it is not retained in Lella storage. Values cannot be reliably erased from a third-party site's JavaScript memory.

Automated screenshots mask input/textarea/editable text. Manual takeover intentionally shows the user's actual page. Websites can echo personal information into ordinary body text or images, which generic input masking cannot reliably remove. Do not claim complete screenshot/body-text redaction or zero data retention. Responses uses `store:false`; that setting alone is not a guarantee of zero provider retention. Website requests still transmit entered information to the destination the user is shown.

Final submission requires an approval tied to the current page digest (including form values), observed control and expiry. Payment items/quantity/prices/fees/total/currency/masked method must match current page text. Delivery, appointment and recurring details are carried on the approval and checked against visible text; detected delivery/booking/recurring contexts require them. Unknown form submits are conservative approval boundaries. Prior unverified same-page/control submissions cannot receive another approval. Payment duplicates are additionally blocked at the merchant level. A click is marked uncertain **before** execution. Only a newly observed receipt marks a submission confirmed; otherwise it remains submitted/unverified.

Limit: arbitrary websites can attach side effects to innocuous labels or JavaScript controls. Semantic classification and observed-page checks are conservative safeguards, not a universal proof for every unfamiliar site. Appointment details are checked as visible excerpts, not independently verified by a calendar API. Incomplete material terms should block the supervised pilot. No claim that passport, residency or healthcare applications are fully completed by the public-page tests.

## Budgets and recovery

Per browser task: calls, input/output token accounting, reserved unreported tokens, actions, elapsed active time and retries. Input/image reservations are estimates; provider-reported usage replaces a reservation. A call can exceed its estimate while in flight; limits are checked before the next browser action. Missing usage retains its estimate rather than charging zero. Numeric usage logs contain no prompts/screenshots/entered secrets. They are token records, **not invoices or actual currency charges**. Main chat orchestration and legacy external observers have separate existing accounting; these limits do not impose an account-wide spend cap.

Repeated semantic actions against unchanged observations stop even if model narration changes. OpenAI 429/500/502/503/504 responses have at most two backoff retries, also constrained by task calls/retry budgets. Unknown network outcomes and browser submissions are not automatically retried. “Continua con un nuovo budget” explicitly starts another allowance on the same task; prior allowance usage remains in budget history and numeric logs. “Termina attività” cancels it. Refreshing a page does not renew the allowance.

## Configuration (names only)

OpenAI browser: `OPENAI_API_KEY`, `OPENAI_BROWSER_MODEL`, `LELLA_BROWSER_AGENT_PROVIDER`.
Existing chat: `ANTHROPIC_API_KEY`, optionally `ANTHROPIC_MODEL`.
Browser: `LELLA_BROWSER_PROVIDER`, `LELLA_CHROME_CHANNEL`; optional hosted Browserbase requires `BROWSERBASE_API_KEY`, `BROWSERBASE_PROJECT_ID`.
Storage: `LELLA_SECURE_DIRECTORY`.
Limits: `LELLA_BROWSER_MAX_CALLS`, `LELLA_BROWSER_MAX_TOKENS`, `LELLA_BROWSER_MAX_ACTIONS`, `LELLA_BROWSER_MAX_MS`, `LELLA_BROWSER_MAX_RETRIES`.
Local build/test only: `LELLA_BUILD_DIRECTORY`, `LELLA_BUILD_NO_CACHE`, `LELLA_TEST_URL`, `TEST_BASE_URL`, `TEST_ORIGIN`, `TEST_REQUEST_ORIGIN`.

The existing default provider remains unchanged until credentials are configured. Select the OpenAI provider only after the probe below succeeds. Keep credentials server-side; never put them in chat or public-prefixed environment variables.

## Validation and supervised pilot

1. Configure OpenAI's key and a model available to that account on the server. Run `node scripts/check-openai-browser.mjs`. It sends only a minimal non-sensitive request and reports status/usage without secrets. At implementation time it reported **OPENAI_API_KEY missing; no request sent**. Therefore live OpenAI model behavior is not yet verified.
2. Select OpenAI as the browser decision provider and restart an isolated local instance. Keep the existing chat provider configured. Start with small budget limits.
3. Run `node --test tests/openai-browser-runtime.test.mjs tests/browser-worker.test.mjs tests/task-dependencies.test.mjs` and the fixture scripts listed below. The model protocol fixture proves transport/dispatch, not actual model intelligence.
4. In a new test conversation, request read-only navigation on a public service. Verify one preview/session persists, options are observed, and completion cites actual evidence. Do not use a real submission in this first pass.
5. With the user present, test one login. Enter credentials and OTP only in the private card. Confirm exact destination, pause/resume, same task/session and correct subsequent page. Use takeover for unsupported passkey/QR/CAPTCHA; never assume it is automated.
6. Prepare one purchase/booking **without committing**. Verify every item, amount/fee, delivery or appointment detail, and recurrence on the approval. Change a detail and confirm the approval expires. Stop if terms are absent.
7. Disconnect the chat while navigating, reopen recovery and resume. Verify the original page and task. If the browser has died, expect a blocker and start a deliberately new task only after checking any potentially submitted operation.
8. Test a budget stop and explicit continuation, then terminate and verify browser cleanup. Only after these checks should a user independently approve a real consequential action.

### Changed files

Runtime: `lib/browser-agent-runtime/{provider,budget,backoff,private-fields}.ts`; `lib/browser-worker.ts`; `lib/browser-agent.ts`; `lib/agent/task-journal.ts`; `lib/browser-session.ts`; `lib/browser-controls.ts`; `lib/browser-approval.ts`; `lib/browser-auth.ts`; `lib/browser-payment.ts`; `lib/browser-personal-form.ts`; `app/api/browser/route.ts`.
UI/config: `.gitignore`; `components/browser-recovery.tsx`; `components/browser-approval-card.tsx`; `.env.example`; `DESIGN.md`; `next.config.ts` (optional cache-free build for constrained disk).
Checks: `scripts/check-openai-browser.mjs`; `tests/openai-browser-runtime.test.mjs`; `tests/browser-runtime-e2e.mjs`; `tests/browser-runtime-ui.mjs`; `tests/browser-public-readonly.mjs`; `tests/local-session-restore.mjs`; `tests/browser-worker.test.mjs`; `tests/browser-api.test.mjs`; `tests/browser-disconnect.test.mjs`; `tests/chat.test.mjs`; `tests/waitlist.test.mjs`; `tests/local-http.mjs`.

### Evidence

Final results are recorded in `docs/openai-browser-verification.md`. Public-page results: `output/verification/browser-public-readonly.json`. UI captures: `output/playwright/browser-runtime-1440.png`, `browser-runtime-360.png`, `personal-desktop.png`, `personal-mobile.png`.
