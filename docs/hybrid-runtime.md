# Hybrid execution in Lella

Managed public research uses the official OpenAI SDK 7.43.0 Agents API. Existing controlled browser execution remains responsible for authenticated and consequential work. `lib/managed/chat.ts` classifies intent conservatively and enters the existing chat stream; `lib/managed/runtime.ts` consumes provider events, rather than implementing another action loop. No database migration or website-specific workflow was added.

The previous failures involved bounded DOM execution, premature manual handoff, task budgets, context routing, and completion checks. Existing integrations were not a managed autonomous runtime. They remain useful for controlled execution and its approval boundary. A read-only goal containing “do not submit” incorrectly triggered transaction-completion evidence; this is now covered by a regression test.

Managed sessions are owner-scoped in the existing encrypted store. Reconnection retrieves required actions and saved output without replaying the original request. A protected interaction cancels managed execution and offers controlled continuation with the goal and findings. Cookies, provider sessions and authentication are not transferred. New authentication may be required.

## Boundaries

Hosted origin permission is not transaction approval. The hosted lane has no account integrations, saved profile or credentials and is intended only for public research. Intent routing and model instructions are not a provable per-click transaction sandbox. Consequential/authenticated tasks must use controlled execution, whose existing execution layer enforces approvals. If an absolute guarantee against arbitrary public-site writes is required, use controlled execution for all browsing until the provider offers per-action gates.

Hosted screenshots were absent in the live test despite `include_screenshots:true`; the card explicitly reports that no image was supplied. It is not a continuous live view. Hosted passkeys/QR sign-in and seamless live-session transfer are not implemented. Controlled user takeover remains available where the browser/device supports the identity provider; live SPID/CIE/passkey flows were not tested here.

The service rejected the documented `spend_control` parameter. This integration does not claim a provider-enforced spending cap; it bounds local run time and cancels the turn on timeout. Existing controlled budgets remain in effect.

## Configuration

- `OPENAI_API_KEY`: account with Agents API and hosted environment access.
- `LELLA_AGENT_RUNTIME=hybrid`.
- `OPENAI_MANAGED_MODEL=gpt-6-astra`; optional `OPENAI_ROUTER_MODEL`.
- Existing controlled Chrome or Browserbase configuration, secure-store key and application authentication remain required.
- Production requires a public HTTPS origin and production account/session configuration. No domain was selected in this session.

## Reproducible checks

`scripts/managed-research-check.mjs`: real hosted PosteID research. Passed: three official sources, eight browser operations, recovery from one navigation failure, zero screenshots. No login, form submission or purchase.

`scripts/controlled-auth-check.mjs`: real OpenAI decisions and controlled Chrome against an isolated synthetic site. Passed: credential handoff, separate OTP, same browser and task resumption, verified active-account text. No real credentials used.

`tests/chat-browser-vertical.mjs`: actual chat route and controlled browser with deterministic model fixture, including handoff and verified response. Passed.

`scripts/hybrid-ui-check.mjs`: live chat acceptance plus desktop/mobile captures. This is a paid integration test; inspect its output, not just the presence of source links, to establish browser execution and completion.

Final live chat acceptance: passed through `/app`, including origin permission and same-task continuation. It opened two official Poste pages in the hosted browser and compared a third public guide using search after a security challenge blocked direct navigation. The final answer explicitly disclosed that distinction. This is separate from the direct SDK acceptance that opened three official resources. No authentication or payment occurred. Desktop 1440px and mobile 360px were inspected; raw table syntax was subsequently converted to plain readable rows using the existing bubble styling. No animations or design tokens were added.

Validation: 171 tests passed, TypeScript passed, final production build passed, including the output/cancellation patch. The controlled runtime's existing approval tests remain green; real purchases and real identity-provider authentication were deliberately not exercised.

## Cost and expired-session recovery correction (25 October)
Recent local logs exposed 53k–56k input-token chat calls and repeated expensive retries. The model replay is now bounded independently of stored chat history; prior evidence no longer resends whole answer trees. Chat orchestration preflights serialized input size and allows up to 15 model calls per turn (overridable via LELLA_CHAT_MAX_CALLS), forcing a delivery on the last remaining call instead of erroring out mid-turn. These are call/input limits, **not a dollar cap**; controlled browser and hosted runtime have separate existing budgets. Short controlled-task continuations bypass the paid routing classifier. Router usage is now logged, including OpenAI cached-input counts where supplied. Hosted costs still require the provider billing dashboard for reconciliation.

Expired browser recovery preserves the task and confirmed answers, restarts at the task's original service URL, and explicitly reports that authentication may be required again. Pending/uncertain submissions and cancelled/completed tasks cannot be replayed. A blocked worker terminates the planner loop instead of inviting repeated paid repair calls. No live model tests were used to validate this correction; regression and chat/browser fixture tests use local deterministic responses.
