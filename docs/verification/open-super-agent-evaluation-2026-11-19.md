# Open-super-agent evaluation and Lella handoff improvements

Evaluated 19 November 2026. Decision: adapt the persistent-viewer and control-ownership patterns; retain Lella's browser driver, owner isolation, secret handling and approval system. No new production dependency or replacement agent runtime was installed.

## Upstream examined and executed

[kadaliao/open-super-agent](https://github.com/kadaliao/open-super-agent), v0.24.0, MIT, pinned at `9e8a03f8002b6c427d6fa9296b7e662e2cb4555d`.

Relevant source:

- [Computer.tsx](https://github.com/kadaliao/open-super-agent/blob/9e8a03f8002b6c427d6fa9296b7e662e2cb4555d/web/src/components/Computer.tsx): keep the viewer connection mounted; change read-only/control mode separately.
- [base.py](https://github.com/kadaliao/open-super-agent/blob/9e8a03f8002b6c427d6fa9296b7e662e2cb4555d/osa/computer/base.py): explicit human/bot ownership and rejection of page-dependent actions queued before handback.
- [cdp_helper.py](https://github.com/kadaliao/open-super-agent/blob/9e8a03f8002b6c427d6fa9296b7e662e2cb4555d/osa/computer/cdp_helper.py): tested unmodified against disposable real Chrome.

An isolated Python environment ran `tests/test_computer.py`, `tests/test_computer_socket.py` and `tests/test_approval_rules.py`: **19 passed**. These are upstream fixture tests; they do not establish end-to-end reliability of the whole agent or its noVNC interface.

`scripts/evaluate-open-super-agent.mjs` performed the browser-driver comparison. Machine-readable results: `open-super-agent-driver-2026-11-19.json` in this directory.

| Probe | Result | Consequence for Lella |
| --- | --- | --- |
| Lella scroll at pointer over an off-centre nested menu | Menu moved 650 px; document stayed at 0 | Retain pointer targeting |
| Upstream helper wheel over that scenario | Document moved 700 px; menu stayed at 0 | Do not replace Lella's scrolling with it |
| Upstream document scroll to QR-location fixture | Passed | Basic document scrolling works in this fixture |
| Upstream snapshot after manual test OTP entry | Test OTP appeared in snapshot | Do not adopt helper snapshots for private forms |
| Upstream inspector classifies Italian `Paga ora` | Did not mark it as submission | Retain Lella's Italian approval handling |

The last two findings concern the helper output, not proof that every path through the full upstream application exposes secrets or bypasses approval. No real OTP, payment, government identity or external transaction was used. One scripted timing sample, including a 100 ms settling delay, measured 170 ms for Lella's nested-menu action and 771 ms for the upstream helper; this is not a general agent benchmark.

## Integrated changes

1. `BrowserPanel` moves a stable portal host between the compact preview and the expanded dialog. The image, viewer instance and zoom state survive expansion/collapse. Manual control and whether the view accepts input are separate states.
2. Screenshot capture has its own coalesced request path, independent of the input/control queue. A stalled screenshot no longer holds up a click. Capture output is discarded if ownership changes before completion.
3. A persisted control revision changes on takeover/handback. Input from an earlier control period is rejected. Frames and session state carry the revision; the viewer waits for the matching manual frame before sending input.
4. Collapsing, changing or unmounting the viewer invalidates unsent input. Already dispatched actions may finish; queued typing does not replay when the viewer reopens.
5. Explicit takeover and input refreshes bypass background visibility throttling for one frame. Passive polling remains suspended when hidden. This covers an occluded/hidden-page edge case without continuous background capture.

These are Lella implementations inspired by upstream patterns, not a transplant of the upstream noVNC, authentication or action-execution stack. Existing pause gates, payment checks, same-task resume and owner-bound separate Linux computers remain in use.

## Verification

Before the backend change, two new regression tests failed: a click was blocked by a deliberately stalled capture, and an old control revision could execute in a new takeover. Both now pass. Six focused tests also cover capture coalescing, discarding an old frame, refusing input while the worker is busy or manual control is absent, and rejecting clients that omit the takeover revision.

**303 regression tests passed. Typecheck (`npm run lint`) and an isolated production build passed.** The repository's lint command is TypeScript checking; it is not an additional ESLint run. Build output used a separate directory and was removed after verification to conserve disk space.

The rendered UI was exercised with real Chrome and WebKit against disposable OpenBot Linux computers, using the actual browser API route and session code. The chat response and portal contents were fixtures; no model calls or real purchases were made.

Coverage in `tests/browser-handoff-ui.mjs`:

- stable image identity across expansion/collapse;
- explicit takeover while `document.hidden` is true;
- manual state retained across page reload and CDP reconnection;
- full viewport visible in a short window; zoom pans locally before remote scroll;
- click, Tab/Shift+Tab, test OTP typing and Enter;
- unsent typing cancelled on collapse/reopen;
- off-centre provider menu scroll and selecting Provider 14;
- bounded wheel bursts under 150 ms simulated input-request latency;
- dragging a real Linux scrollbar;
- scrolling inside an iframe to a QR-location marker while the parent stays still;
- Chrome CDP touch swipe; WebKit synthetic touch-pointer handler coverage;
- decoded screenshot pixels match the settled remote view after iframe and mobile scrolling;
- same-task handback, no test OTP in chat, no horizontal overflow;
- desktop 1440 px, tablet 768 px, mobile 360 px screenshots.

The final Chrome run measured 77 ms to the retained frame, 157 ms to a matching interactive frame and 68 ms for six typed characters to reach the remote browser. The final WebKit run measured 46 ms, 73 ms and 103 ms respectively. Fifty wheel events became four remote commands with ten (Chrome) and eleven (WebKit) frame requests during the latency probe. These are local samples, not production latency guarantees. A concurrent verification run recorded only one preview request during that short probe; running it alone passed. Frame-rate performance under sustained host resource pressure is not established.

Earlier WebKit intercepted-route runs reported a cancelled fetch as an access-control diagnostic during reload. The harness records that exact reload-only diagnostic separately; other errors still fail. The final isolated run recorded zero such diagnostics. This is not evidence of a cross-origin production failure.

## Native Safari limitation at the original evaluation

**Follow-up, 20 November:** Native Safari takeover, nested-menu scrolling, selecting a hidden provider, document scrolling to the QR-location marker, collapse/reopen and handback subsequently passed in an isolated normal Safari window. See [the native Safari verification](native-safari-handoff-2026-11-20.md) for evidence and scope. The paragraph below records the earlier blocked attempt.

Safari 26.6.2 WebDriver could not start because Allow Remote Automation is disabled. A native UI attempt opened a disposable local test tab and reached manual mode, but did not establish successful scrolling. The subsequent native retest was stopped by automatic approval review because a full Safari accessibility snapshot could expose unrelated signed-in tabs. No such access was pursued after that rejection. **Native Safari is not certified by this report.** WebKit tests are useful coverage, but are not equivalent to testing the user's authenticated INPS/Poste session.

`scripts/browser-handoff-native-fixture.mjs` provides a loopback-only fixture for a future approved native Safari check. It creates its own temporary owner and OpenBot computer, mocks all account/chat data, forwards only test browser actions, and has a cleanup endpoint. Its earlier failed setup left one disposable container; that specific container was initially stopped, then removed as part of the approved cleanup. Existing user computers were preserved. OpenBot retains profile/workspace volumes after container removal; automatic approval review blocked deletion of six identified test volumes, and user approval was requested. The user approved deletion of exactly those six volumes; their three stopped test containers were detached and those six volumes were deleted. No other volumes were deleted. Temporary upstream Python/checkout data and the newly downloaded WebKit test browser were removed after testing to conserve space.

## UI and motion review

Shared design tokens, approved assets and copy were preserved. `DESIGN.md` records the stable-viewer contract. Desktop/mobile screenshots were inspected for clipping, reachable controls and overflow. Impeccable's mechanical detector returned no findings on the changed components/CSS.

| Before | After | Why |
| --- | --- | --- |
| Viewer remounted between card and dialog | Same viewer and image move between slots | Preserve continuity and avoid a fresh loading state |
| Frame and input shared a queue | Capture and input proceed independently | A slow image must not delay the user's control |
| Queued typing could survive UI/control changes | UI epoch and server control revision reject stale work | Prevent surprising actions after handback |
| Hidden-page throttle also suppressed explicit refresh | Explicit actions request one frame | Keep direct interaction responsive without background polling |

Motion verdict: **approve for this scoped change**. No new animations, layout transitions, easing values or motion dependencies were added. Existing reduced-motion handling remains. React review covered stable effect dependencies, cleanup of timers/listeners, same portal identity, scoped API requests and typed control metadata.

## Reproduce

From the Lella repository with the preview running and OpenBot healthy:

```sh
node --test tests/browser-takeover-lanes.test.mjs
LELLA_TEST_BROWSER_PROVIDER=openbot node tests/browser-handoff-ui.mjs
LELLA_TEST_UI_ENGINE=webkit LELLA_TEST_BROWSER_PROVIDER=openbot node tests/browser-handoff-ui.mjs
npm run lint
npm test
```

Install Playwright WebKit separately if absent (`npx playwright-core install webkit`). Run browser suites serially to avoid contention. The upstream helper comparison accepts a checked-out repository path as its first argument. It deliberately reports failures rather than treating the upstream marketing claim as evidence of suitability.

Final preview check: `http://127.0.0.1:3000/app` returned HTTP 200. The two pre-existing user computers remained healthy. The Mac still had less than 1 GB available after cleanup; further disk cleanup is separate from the verified handoff changes.
