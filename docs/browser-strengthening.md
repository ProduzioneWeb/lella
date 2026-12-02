# Browser reliability update

The production runtime remains Lella's guarded Playwright executor with Stagehand as a navigation observer. Reverse API Engineer is not used.

## Implemented
- Recheck control identity, visibility and enabled state before execution. A same-URL redraw that changes a target now requires a fresh observation rather than acting on an old ordinal locator.
- Bound native-select timeouts and retain the selected-label verification.
- Stagehand recovery is eligible for OpenAI tasks too; it previously ran only on other providers. It still requires the configured Anthropic key and the existing secret-page inspection guard. Stagehand proposes navigation; Lella performs actions and approvals.
- Explicit Stagehand selfHeal configuration; no inference logs or shared server cache enabled.

## Evaluation
`node tests/browser-control-formats.mjs` exercises native/custom dropdowns, label-based controls, checkbox/radio state, disclosures, date grids, iframe controls, rerenders, stale references and final-submission approval.

`node scripts/evaluate-agent-browser.mjs` evaluates the pinned development dependency on a synthetic local page in a separate, disposable Chrome session. It observes the dropdown, acts on the observed ref and verifies the page result. No account, model, cloud browser or HAR capture is used. agent-browser is not exposed to production agent tool calls, so it cannot bypass Lella's approvals. Its own CLI action path is not a drop-in replacement for that executor.

BrowserGym is a research benchmark framework, not a consumer runtime. The local task-based tests adopt the evaluation approach without installing its full Python/benchmark environments. Full BrowserGym and real-provider authentication/OTP evaluation have not been run in this update. Passing controlled cases does not establish that all external websites work.
