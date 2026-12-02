# Native Safari takeover verification

Tested Safari 26.6.2 (21624.5.1.11.3) on macOS using native accessibility, pointer and wheel input. This was installed Safari, not Playwright WebKit.

## Scope

The loopback harness at `127.0.0.1:3003/app` served Lella's real application UI and browser API against a fresh OpenBot computer. Chat/account content and the external portal were synthetic. No real government login, credentials, payment or model completion was used.

## Observed results

| Check | Evidence | Result |
| --- | --- | --- |
| Takeover | Native click on Intervieni nel browser opened the dialog and showed the remote page; server manual=true, revision=1 | Pass |
| Nested provider menu | Native wheel moved menu scrollTop from 0 to 800 while document scrollY stayed 0 | Pass |
| Previously hidden choice | Native click selected Provider 14; the remote page heading visibly changed and dataset.provider became 14 | Pass |
| Document scrolling | Native wheel moved document scrollY to 800; the QR-location marker visibly appeared | Pass |
| Marker fully reachable | Remote marker top=451.3125 and bottom=580.3125 within an 800px viewport | Pass |
| Collapse and reopen | Selected provider and QR-location view remained; no new takeover revision was created | Pass |
| Handback | Native click on Ho finito, continua sent resume; manual=false, revision=2, and the fixture chat received its resume request | Pass |

The handback chat answer is a fixture. The ownership change and input effects were checked against the actual session and remote DOM. The QR marker is a labelled test block, not a working authentication QR code. Native iframe scrolling, touch input, authenticated INPS/Poste flows, and sustained performance were not tested in this run. Earlier Chrome/WebKit iframe and latency coverage remains separate.

Machine-readable evidence: `native-safari-handoff-before-resume-2026-11-20.json` and `native-safari-handoff-after-resume-2026-11-20.json`. Final assertions checked ownership, revision, resume request, provider selection, scroll offset and marker visibility.

## Native automation setup finding

Automatic approval review initially blocked binding Safari because its accessibility snapshot can include unrelated tabs. Testing proceeded after the user explicitly authorized that inspection. Only the local fixture was interacted with.

The original full-screen Safari window did not reliably accept automation text/pointer input; a coordinate action returned noWindowsAvailable. Moving the newly created fixture tab into its own normal window through Safari's Window > Move Tab to New Window resolved this. Native clicks, typing and wheels then worked. This is an automation setup limitation, not evidence that Lella scrolling failed in full-screen Safari; full-screen scrolling remains unverified.

No production code changes were necessary in the fixture run. The isolated test computer and harness were stopped after recording results; persistent Docker volumes were not deleted.

## Follow-up: actual INPS session and fixture isolation defect

When attempting the requested actual INPS test, the real Safari chat at port 3000 displayed the previous INPS conversation but no browser card or saved activities. The authenticated INPS session has therefore not yet been tested.

Inspection found that the native fixture emitted a `lella-browser` cookie on the same hostname as the real app. Cookies are not isolated by port, so this could replace the real app's owner identifier even though the fixture's remote computer and secure storage were isolated. The earlier claim of complete fixture isolation was too broad. No real remote computer was intentionally stopped or deleted, but client session isolation was defective.

The fixture now keeps its temporary owner entirely server-side and strips upstream Set-Cookie headers. `tests/native-fixture-headers.test.mjs` verifies that multiple cookie headers cannot leak through. This prevents future cookie replacement; it does not recover a previously replaced identifier or prove access to the original INPS session.

## Follow-up: read-only permission parsing and real portal observation

The real request to open INPS while forbidding payments, submissions and data changes was stored as a permission restriction. The old parser searched the entire message, including the positive request to use the browser, and consequently denied browser access. `removedPermissions` now examines explicitly negated clauses when present and keeps its conservative fallback otherwise. Regression coverage includes the actual mixed Italian request, inherited negative lists, English restrictions, and persisted rules applied to a subsequent turn. No saved user restriction was deleted.

After the correction, Safari at port 3000 visibly displayed the real authenticated Cassetto previdenziale Artigiani e Commercianti, including its position-selection page. This is evidence of real portal access, not proof that the earlier missing session identifier was recovered. No credentials were entered by the test agent and no payment or government submission was performed.

The requested native interaction verification remains incomplete. Safari's control bridge returned `noWindowsAvailable` for pointer input even while screenshots displayed the window. Leaving fullscreen, raising the window, and duplicating the current local-app tab into a normal window did not restore input; subsequent accessibility calls timed out. The duplicate did not display a browser card. Do not count these attempted actions as a successful takeover or scroll test. The original app/browser was not intentionally stopped. The user has been asked to try takeover and scrolling in the original window while automated verification is blocked.

Validation after the two fixes: 308 automated tests passed; `npm run lint` (TypeScript `tsc --noEmit`) passed. These results do not establish actual Safari/INPS wheel-input success.

## User-assisted real INPS result

Asked the user to open “Intervieni nel browser” in the original INPS card and scroll down and back up. The user reported: **“It scrolls both ways.”** A subsequent native Safari screenshot showed the expanded real `serviziweb2.inps.it` Cassetto Previdenziale Artigiani & Commercianti account page with its scrollbar and position-selection content visible.

Result: real Safari takeover and bidirectional scrolling are **user-confirmed**. The automation independently observed the authenticated page, but did not deliver or measure the successful wheel events; no latency claim is made. The final screenshot showed preview mode with “Intervieni nel browser,” so it does not independently establish a successful agent handback/resume. Authentication QR reachability and subsequent autonomous task completion remain outside this real-session result. The live server and remote browser were left running.

## Real INPS handback: failure, correction and user-assisted retest

The user clicked the original card's pencil icon and “Ho finito, continua” in Safari. The application started a new turn but answered that browser control was unavailable. The authenticated INPS page remained visible. This was a failed handback test, despite the earlier successful manual scrolling report.

The chat router offered saved-task continuation only for unfinished jobs. Completed jobs could retain a live browser card but had no narrowly scoped capability to inspect that session after manual handback. A completed task must not be replayed merely to read its browser.

The correction adds `inspect_browser_handoff` for the exact completed task named in the application's handback message. It validates owner, conversation, task-to-session binding, connection, control revision and reserved-input state. It reads the original page without starting a worker, opening a replacement browser, navigating, submitting or changing the completed job. Completed-task execution remains prohibited. Managed routing cannot intercept this explicit handback. Delivery is gated on attempting the inspection, including when the model initially claims the browser is unavailable.

After the correction, the user repeated takeover and handback in the original Safari chat. Native screenshots observed the loading state and then the new response: the same session was open in Cassetto previdenziale on “Scelta Posizione”, with Gestione Artigiani selected. The visible browser card retained that page. This is a **user-assisted real Safari handback and current-page inspection pass**. Native automation did not perform the click. The result is limited to the existing read-only portal test: it does not verify F24 retrieval, a further autonomous navigation sequence, or payment completion. The server and remote computer were left running.

Regression coverage includes owner/thread isolation, cancelled and completed task boundaries, original session reuse, unavailable or reassigned sessions, login/payment/manual-control gates, control changes during observation, and refusing a fabricated browser-unavailable answer before inspection. The full suite initially ran 324 tests: 303 passed and 21 failed because the sandbox denied loopback networking or fixture-server binding. Rerunning the affected four test files with loopback access passed all 23 tests (including their two previously passing tests). Two additional observation-race cases were then added. Final focused regression and TypeScript results are recorded below.

Final validation: **40 focused handback/continuation/payment-gate tests passed**; `npm run lint` (`tsc --noEmit`) passed. No production build or further live navigation was claimed for this correction.
