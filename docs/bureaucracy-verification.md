# Bureaucracy verification — 2026-10-22

This is a verification record, not a claim of universal portal support.

## Verified boundaries

| Flow | Environment | Result | Limit |
| --- | --- | --- | --- |
| Login → OTP → manual takeover → same-session resume → approval → receipt | Actual Chrome, controlled site and model decisions | Passed | Not a government submission |
| Checkout → secure test card → approval → receipt, duplicate protection | Actual Chrome and live model, simulated merchant | Passed | No money moved |
| Browser handoff UI, desktop/mobile | Rendered app, controlled API/site | Passed | No real identity provider used |
| ANPR residency entry | Real public portal and live model | Paused at authentication; 3 visible auth controls | No login or residency change submitted |
| Health-card reissue entry | Real public portal and live model | Reached Agenzia Entrate login; 2 visible auth controls | No login or request submitted |
| INPS NASpI | Real public portal and live model | Failed: observed service links reached official courtesy/error page | Not verified end-to-end |

## Fixes made from failures

- Authentication handoff cannot count as a finished authentication-only task.
- Finish decisions require an exact observed page excerpt; whitespace is normalized. This is a grounding check, not proof of semantic correctness or receipt authenticity.
- INPS non-essential-cookie dismissal no longer requires consequential-action approval.
- Non-submitting “Utilizza il servizio” / “Accedi al servizio” buttons may open service navigation; form submissions retain approval checks.
- Hidden controls are filtered before per-control inspection; the original INPS page exposed over 1,100 controls to the old scanner.
- Repaired the reasoning test loader after playbooks gained a module dependency.

## Reproducible checks

- `npm test`
- `npm run lint`
- `npm run build`
- `node tests/local-browser-flow.mjs`
- `node tests/payment-worker-live-check.mjs` (live model usage, simulated payment only)
- `node tests/browser-handoff-ui.mjs` (requires running app)
- `node tests/cookie-navigation.mjs`
- `CHECK_TARGET=residency node tests/bureaucracy-live-check.mjs`
- `CHECK_TARGET=health-card node tests/bureaucracy-live-check.mjs`
- `CHECK_TARGET=benefits node tests/bureaucracy-live-check.mjs` (known failing portal path)

Live checks use isolated temporary storage, stop before authentication/submission, and do not use saved user credentials. They verify worker navigation from an observed official URL, not the complete chat discovery path. The script exits nonzero when authentication is not reached; a generic action-required handoff is not enough to pass.

## Still unverified

Authenticated government forms, document uploads, actual submissions, real administrative payments, resulting receipts, scheduled status tracking, and every authority/procedure outside the cases above. These require procedure-specific tests and, where applicable, an authorized user session and approval. The procedure registry remains a discovery taxonomy, not a crawled verified knowledge database.

## INPS follow-up and recovery fixes

A fresh Chrome trace (without Lella interception) showed HTTP 500 from the observed `https://servizi2.inps.it/servizi/GedoDS` link, followed by a 404 courtesy page. The official login redirect also returned 500 in that browser environment. This does not establish a global INPS outage: a separate web fetch reached authentication. No working Chrome route was verified.

Lella now retains document HTTP status and heading, detects error documents before model actions, and returns `blocked / search_alternative` rather than misleading authentication requests. The chat orchestrator is instructed to discover another official entry. A blocked task can accept a newly observed URL while retaining its original goal and browser session; previously resume discarded the replacement URL.

`tests/browser-recovery-flow.mjs` passed with real Chrome: HTTP 500 → blocked without login → verified alternate URL → same task/session → secure login. Unit tests cover HTTP 403/404/500/503 and HTTP-200 courtesy pages. Final regression suite: 94 passed. The live INPS check now exits with the concrete blocker in 14 seconds, rather than spending its budget retrying the error page. This remains a failed service-access check, not successful INPS completion.

## Homepage navigation follow-up

Verified in fresh Chrome using only visible clicks, in one session: INPS homepage → reject optional cookies → type NASpI → Search → reject the reappearing cookie dialog → NASpI monthly-benefit result → Utilizza il servizio → citizen service link. The final service request still returned HTTP 500 and redirected to the 404 courtesy page. This reproduction did not open deep service URLs directly.

Fixed a separate Lella control-classification bug: GET forms containing a `role=search` landmark and ordinary text input are now recognized as searches. POST submissions remain approval-gated (`tests/search-navigation.mjs` passed). Worker guidance now prefers visible controls and a verified-homepage fallback for failed deep entries. 94 unit/integration tests and production build passed.

The live model run stopped when the Anthropic API reported exhausted credit, so the complete revised model-driven homepage flow is not verified. The subsequent Chrome reproduction used explicit browser actions, without model API calls. No credentials or applications were submitted.

## Retest after API credit replenishment

The live model resumed successfully. From the homepage it rejected optional cookies, searched NASpI, clicked the monthly-benefit service result, opened “Utilizza il servizio”, and clicked the citizen service. The test completed in 57 seconds with `blocked / service_unavailable / search_alternative` on the INPS courtesy page (HTTP 404), with zero authentication controls visible. The revised model-driven homepage navigation is now exercised, but INPS authentication and submission remain unverified. The test deliberately exits nonzero for this outcome. No credentials or applications were submitted.

## Working INPS configuration found

A controlled comparison of the same homepage → Accedi flow showed headless Chrome returning 500/404 while visible Chrome reached the official authentication page with HTTP 200. This isolates a browser-mode compatibility difference in this environment; it does not establish INPS's internal cause.

Implemented `LELLA_LOCAL_BROWSER_MODE=auto`: exact INPS hosts use standard visible Chrome; other local targets retain headless Chrome. Explicit headed/headless overrides are supported and validated. No user-agent spoofing, challenge bypass or credentials are involved. A desktop/display is required; this does not validate Browserbase/cloud behavior.

The live Lella worker then passed `CHECK_TARGET=benefits-home node tests/bureaucracy-live-check.mjs`: homepage → optional-cookie rejection → visible navigation/search → Per disoccupati → NASpI service → citizen service → official login at `serviziweb2.inps.it/AS0207/PassiLogin/jsp/spid/loginSPID.jsp`, action_required, three visible authentication controls, 52 seconds. This supersedes the earlier failed local access result. Login and application submission themselves remain unverified.

Type checks and 96 unit/integration tests passed after the change.
