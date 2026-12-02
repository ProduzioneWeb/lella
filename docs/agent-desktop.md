# agent-desktop integration status

Pinned package: agent-desktop 1.2.0 (Apache-2.0), isolated OpenBot Linux computer only. No Mac accessibility access.

The private authenticated bridge exposes status and a narrow native-select fallback. It accepts a random temporary label and observed option, not commands or model-supplied refs. Lella validates the current DOM control and option, uses a unique temporary accessible label, and verifies the resulting DOM selection before reporting success. Existing purchase/submission approval paths are unchanged. Raw desktop snapshots stay inside the computer; no secret-entry or clipboard tool is exposed.

Enabled locally after live verification: `LELLA_AGENT_DESKTOP=1`, `LELLA_OPENBOT_IMAGE=lella-openbot-computer:b6932d3-desktop-v1`, `LELLA_OPENBOT_BROWSER_MODE=headed`. New computers use the desktop image; the default compose configuration remains the original headless image unless opted in.

Build `deployment/openbot/desktop.Dockerfile` as `lella-openbot-computer:b6932d3-desktop-v1`. After the live dropdown and restart tests pass, configure the supervisor with that image and `COMPUTER_BROWSER_MODE=headed`, then enable the Lella flag. Do not replace a running user session just to activate this; retain its browser profile and switch at the next safe session boundary.

2026-11-10 validation: corrected Chromium and AT-SPI to share one virtual display; cleared stale display locks on restart. The real synthetic dropdown selection passed twice, including after restart. Unauthenticated requests and unsupported commands were rejected. Lella's owner-bound adapter passed DOM-value verification, accessible-label restoration and takeover exclusion. Existing CDP reconnect, compact preview, user takeover/resume and cookie persistence tests passed. Eight focused regression tests, TypeScript and production build passed. No paid model calls or personal information were used.

Scope: native dropdown fallback only, after Playwright selection fails. This does not provide arbitrary native dialogs, desktop-app automation, or universal website compatibility. Scripts: `node scripts/verify-agent-desktop.mjs` and `node scripts/verify-openbot.mjs`.
