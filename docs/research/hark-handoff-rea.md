# Hark handoff: public evidence and Lella implementation

Reviewed and tested 12 November 2026.

## Research boundary

- The supplied [GitHub topic](https://github.com/topics/reverse-engineer-anything) leads to [morluto/rea](https://github.com/morluto/rea). Ran `rea-agents@6.9.0` with an isolated Node 24.22.1 runtime in `/tmp`; no dependency or agent registration was added to Lella.
- [Hark's public guide](https://hark.com/using-hark) describes Handoff as a cloud computer that can interact with websites. That describes product behavior, not its private implementation or a reusable backend API.
- The available Hark browser was signed out. No account was created, credentials entered, or private endpoints probed. Earlier signed-in observations and their limits are in [hark-observations.md](hark-observations.md).
- Downloaded the 24 JavaScript scripts referenced by the public homepage. REA analyzed 22 files, skipped two after their 512 MiB heap limits, and reported zero parse failures for the analyzed files. Semantic retention was deliberately bounded; this is partial static evidence, not complete reverse engineering.
- The literal `handoff` matches inspected in the public scripts were Motion animation handoff, not browser ownership transfer. The actual signed-in handoff runtime, streaming transport, model, vault and backend session lifecycle were not established.
- Full analysis succeeded as a bounded operation after the initial timeout. The summary has parent evidence ID `ev_e7a3b50893731c8f5f12d63a1c6a03b342ba6d3fd0ca7f0e10ac6c1da7317703`. Public artifact digest: `8222ac99089b552ff1f8c7581e34c56d61fd60604d22b6a383017248325105a3`. Raw evidence remains temporary at `/tmp/lella-rea-hark/public-analysis-final.json`; no Hark source code or assets were copied into the application.

## Implemented in Lella

Reuse the existing controlled browser, task journal, private forms, approval executor and compact browser card. No new agent framework or paid service was introduced.

| Before | After |
| --- | --- |
| Verification-only recovery could clear an active manual takeover. | Recovery preserves user ownership; the worker remains paused. |
| Remounting the browser panel reset its manual-control display. | An owner-scoped status endpoint supplies current control state; polling stops while the document is hidden and cleans up on unmount. |
| Reload retained messages but lost browser cards. | The tab retains only opaque message/task IDs. The server restores live, unfinished cards only for the current owner and conversation. No new browser is launched and no task is automatically resumed. |
| Resume released control without a live-page readiness check. | Resume waits behind queued input, verifies the original session and page are reachable, then returns the original task ID. Failure leaves the browser paused. |

Collapsing the expanded browser preserves manual control. Reload does not automatically open a modal. Server busy state disables takeover/resume while an agent action is executing. Existing payment-entry and consequential-action approval gates remain enforced.

## Verification

- `npm test`: **266 passed**, zero failed. Includes owner/thread isolation, expired/disconnected/replaced session rejection, manual recovery, payment gating, and other existing regressions.
- `npm run lint` (TypeScript): passed.
- `LELLA_BUILD_DIRECTORY=.next-handoff-check LELLA_BUILD_NO_CACHE=1 npm run build`: passed.
- `node tests/browser-handoff-ui.mjs`: real Chrome and real browser API handler; verified collapse, page reload during takeover, restored manual state, private OTP input, keyboard and scroll input, original-task resumption, no secret in chat, no horizontal overflow or JavaScript errors. Inspected screenshots at **1440px** and **360px**, including the light variant.
- `node tests/local-browser-flow.mjs`: real browser worker with fixture site/model; secure login → OTP → takeover → same-browser resume → approval → verified receipt. Checks worker exclusion, no duplicate submission, owner isolation and encrypted cookie restoration. Updated the old fixture to use task-specific sessions and provide appointment details required by the existing approval gate.
- Impeccable detector: no findings in the changed components. React review checked effect cleanup, scoped/minimal persistence and server authorization. Visual review retained existing tokens and controls; no new motion or animation was added.

These are controlled tests with synthetic credentials and no paid model calls or real purchases. They do not prove live SPID/CIE/passkey support, universal merchant acceptance, cloud-provider reconnection after expiry, or identical behavior to Hark's signed-in application. Restoring a card cannot resurrect an expired computer. Managed-browser and Phone Harness handoff implementations were not changed or tested here.
