# Universal execution engine — implementation status

Date: 2026-10-24. This is an incremental upgrade, not a claim that all websites or marketed tasks work.

## Audit and architecture

Lella is a Next.js 15 / React 19 application. The chat route plans and routes tools; the browser worker performs bounded observe/action/reobserve cycles. Playwright owns isolated task browser sessions (local Chrome or Browserbase). Encrypted owner-scoped task journals and session references support recovery. Existing components provide chat browser previews, private forms, approvals and manual takeover. Stagehand 3.7.3 is already installed for target discovery; it does not bypass the guarded executor. Browser Use is an optional supplemental observer, not the primary engine. Supabase/runtime services provide deployment authentication and jobs; local development uses encrypted filesystem persistence.

Reuse was chosen over another agent/browser dependency. No dependencies were installed. The current approved visual design was not changed.

## Provider choice

Developer-managed Playwright plus OpenAI Responses computer tooling preserves the current browser/context and Lella's preview. Hosted Agents API browser sessions were evaluated but are not implemented: adopting them requires a separate session/event/handoff adapter. The official Stagehand repository now documents newer APIs than the installed version; no unverified upgrade was applied.

The worker keeps its DOM action path. After a failed observation/action, an optional OpenAI computer-tool proposal can identify a left click. It must resolve to exactly one current visible/enabled bound DOM control. All execution still passes through `controlAction`, including approval checks. Ambiguous pixels, batches, safety checks and unsupported actions fail closed. Canvas-only interaction, drag and arbitrary pixel typing are not supported. The screenshot handshake is bounded to two requests; the budget conservatively reserves both calls. No generated code is executed.

## Implemented changes

- Persistent public lifecycle/history: CREATED, PLANNING, RUNNING, WAITING_FOR_USER, RESUMING, VERIFYING, COMPLETED, FAILED, CANCELLED. Existing transport status names remain compatible.
- Public result classification and completion evidence hash exposed through the owner-authenticated browser state endpoint.
- Completion rejects pending/error evidence and requires confirmation language/identifiers for consequential goals. This is a conservative heuristic, not a formal semantic verifier.
- Optional actual Responses `computer` tool fallback, with forced tool use, bounded screenshot handshake, usage logging, cancellation and guarded DOM binding.
- Input masking in worker screenshots covers frames and filled controls, rather than merely making text transparent.
- Local browser processes no longer inherit the application environment/API keys.
- Raw-card challenges and legacy card-fill execution disabled. Payment preparation returns manual handoff without fields. Local remote-text input is blocked during payment entry.

Existing capabilities retained: observed-URL navigation, DOM reads, native/custom selection, scrolling, search, bounded retries, same-session auth/OTP handoff, owner isolation, encrypted checkpoints, approval tied to exact page/order state, and protection against replay of uncertain submissions.

## Exact files changed in this increment

Created:
- lib/agent/task-lifecycle.ts
- lib/browser-agent-runtime/computer.ts
- tests/task-lifecycle.test.mjs
- tests/computer-proposal.test.mjs
- tests/payment-policy.test.mjs
- tests/computer-live-check.mjs
- tests/chat-browser-vertical.mjs
- docs/universal-engine.md

Modified:
- lib/agent/task-journal.ts
- lib/agent/completion.ts
- lib/browser-worker.ts
- lib/browser-agent-runtime/budget.ts
- lib/browser-payment.ts
- lib/browser-interaction.ts
- lib/browser-session.ts
- app/api/browser/route.ts
- tests/browser-worker.test.mjs
- tests/browser-runtime-e2e.mjs
- tests/completion.test.mjs
- .env.example
- .env.local (computer model setting only; secrets not reproduced)

## Verification

- TypeScript check: npm run lint.
- Automated suite: npm test (includes new lifecycle, visual-binding, safety-check, payment-policy and completion tests).
- Real Chromium fixture: node tests/browser-runtime-e2e.mjs. Exercises worker navigation, verification, separate login/OTP, wrong-owner/replay/expiry, approval page changes, reconnection and fail-closed session loss. Model decisions here are protocol fixtures.
- Real API check: LELLA_RUN_LIVE_COMPUTER=1 node tests/computer-live-check.mjs. One synthetic page, real OpenAI computer-tool response, guarded click, verified resulting heading. No account or transaction. Successful run used 1,451 input and 31 output tokens.
- Production build: LELLA_BUILD_DIRECTORY=.next-provider-fallback npm run build.

The full vertical slice passes through the actual chat route and real Chromium with deterministic model decisions: user request → planning → browser → authentication handoff → same task resume → verification → final chat answer (`node tests/chat-browser-vertical.mjs`). The actual OpenAI computer capability is tested separately with a real API call. This is not a live third-party transaction benchmark. All 167 automated tests, TypeScript and production build passed. The build reported a disposable webpack cache ENOSPC warning but completed successfully.

## Deployment/configuration

- OPENAI_API_KEY: server only.
- OPENAI_BROWSER_MODEL: existing DOM action model.
- OPENAI_COMPUTER_MODEL: model supporting Responses tools:[{type:'computer'}]; locally verified with gpt-6.1-sol. Empty/unset disables visual fallback.
- ANTHROPIC_API_KEY remains optional for configured Anthropic chat/browser/Stagehand paths.
- Existing Browserbase credentials when using that provider; otherwise installed Chrome and persistent server process for local sessions.
- Existing encryption key and private persistent storage must be retained across restarts. Do not expose CDP ports; local CDP binds loopback. Use HTTPS and authenticated owner/workspace routing in deployment.
- Existing LELLA_BROWSER_MAX_CALLS/TOKENS/ACTIONS/MS/RETRIES bound tasks; continuation remains explicit.

Payment entry must occur directly on the merchant through a trusted provider's live view or a user-accessible native browser. A headless local screenshot proxy is NOT a compliant raw-card entry channel. Existing headless sessions are not silently replaced: payment entry may remain blocked until a supported direct-entry channel is available. No payment-provider hosted-fields integration was added.

## Costs

Use actual model billing rates, not guessed prices. For the measured successful visual call, model cost is `(1451 × input_USD_per_million + 31 × output_USD_per_million) / 1,000,000`. A hypothetical rate of $3 input/$15 output would make that call $0.004818; these are illustrative rates, not a price quote. Add chat planning, DOM calls, Stagehand, browser hosting and retries. The two-call visual reservation is conservative. Current usage logs record actual tokens/model/task IDs; monetary reporting and trusted subscription-specific limits remain unfinished.

## Remaining work / limitations

1. Extend the passing chat-level fixture to live authorized third-party tasks and broader benchmark scenarios.
2. Generic multi-tab selection, authorized file transfer and pagination benchmark coverage.
3. Hosted Agents API adapter, if selected later; no claim of integration today.
4. Trusted payment-provider entry and an explicit supported direct-entry channel for remote/headless deployment.
5. General capability metadata/router migration, privacy-safe learned navigation patterns and success-rate/latency/recovery reporting.
6. Server-trusted subscription entitlements and monetary usage estimates; Stagehand currently retains its existing separate metrics and fallback policy.
7. Broader semantic outcome verification (receipt/account state/download/email) beyond exact visible evidence and conservative confirmation checks.
8. Production workspace permissions/isolation audit across all connected tools.
9. Third-party websites can reject automation, require MFA/CAPTCHA or offline steps. No real medical enrollment, government submission, purchase or delivery order was executed in these tests.

## Official sources reviewed before dependency decisions

- https://developers.openai.com/api/docs/guides/agents-api/tools/computer-use
- https://developers.openai.com/api/docs/guides/tools-computer-use
- https://developers.openai.com/api/docs/guides/tools-computer-use-integration
- https://github.com/browserbase/stagehand
- https://playwright.dev/docs/intro
