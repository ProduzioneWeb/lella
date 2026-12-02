# INPS browser mode verification

On 2026-11-04, the same observed Accedi link was exercised in isolated standard Chrome sessions without credentials or model calls.

- Headless: INPS login entry 302 → servizi2.inps.it/servizi/areariservata HTTP 500 → official courtesy page HTTP 404.
- Headed: same entry 302 → same area route 302 → serviziweb2.inps.it/AS0207/PassiLogin/jsp/spid/loginSPID.jsp HTTP 200 with SPID/CIE options.

The local configuration had forced LELLA_LOCAL_BROWSER_MODE=headless, overriding the existing auto compatibility setting. It is now auto. Auto uses ordinary visible Chrome for INPS and its subdomains; no fingerprint spoofing or security bypass. Lella still exposes the same browser card and task session.

Diagnostic: scripts/diagnose-inps.mjs; logs output/inps-diagnostic.log and output/inps-headed-diagnostic.log. No authenticated application was submitted.

The model-driven NASpI acceptance test in auto mode passed: homepage → category/menu → NASpI service selector → observed citizen application entry → actual SPID/CIE authentication, 62 seconds. Test deliberately stops before credentials or submission.

The browser-worker observation now omits redundant link hrefs (actions retain current control IDs) and caps page text at 8000 characters and control context at 240. This reduces the cost of large portal navigation without raising production budget limits. Full URLs remain in the browser/router's observed-link state.

Final retest with 100000 tokens (normal production token limit): PASS in 80 seconds, actual NASpI authentication page with visible SPID/CIE controls. Production build and 217 regression tests passed. Restarted with .next-inps-verified.
