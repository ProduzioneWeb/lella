# Saved browser task continuation — 15 November 2026

## Failure

A short clarification such as “Gestione Artigiani e Commercianti, F24 da recuperare” could be planned as a context-only answer. `run_browser_task` was then omitted unless a narrow continuation phrase matched. The unsupported-browser-refusal check used the same intent gate, allowing the model to report that browser control was unavailable without inspecting the saved activity.

## Change

The prepared chat turn now exposes a resume-only tool schema whenever this owner and conversation have unfinished browser tasks, including context-only routes. Its task ID enum contains only those tasks; optional known details and rules remain verbatim user quotes. Execution checks the actual scoped task list, restores the original URL and goal, and delegates to the existing worker. New browser tasks still require a web route.

The delivery gate now also rejects an unattempted browser-access disclaimer when a saved task exists, independently of the continuation phrase. A real worker invocation is recorded before awaiting it, so an actual failure is not misrepresented as a missing attempt. Existing worker session restoration, budget limits, cancellation and approval checks remain in place.

## Verification

- 289 tests passed with `npm test`, including nine response-route regressions for checkout, the reported F24 clarification, and an unrelated service's PDF receipt clarification; plain-text, typed-answer and question-shaped refusals are covered.
- Scope regressions cover tasks from other conversations, completed/cancelled tasks, a fabricated task ID, a new task attempted through a context-only route, and an unrelated question that must not execute the saved task.
- `npm run lint` (TypeScript no-emit check) passed.
- The running localhost chat route compiled and returned its expected HTTP 400 for an empty messages array. This validation request does not run the model or browser.
- The initial sandboxed full suite could not reach localhost (EPERM); rerunning with local network access passed all tests.

## Limits

The regression tests stub the model and browser worker. They demonstrate route availability, repair and delegation, not an authenticated INPS download. No F24 was downloaded, no payment was performed, and no live authentication/session was reset during this fix. Provider credit errors and an expired external session are separate runtime conditions; this change does not claim to remove them.
