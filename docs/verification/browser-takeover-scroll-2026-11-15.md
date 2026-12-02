# Browser takeover scrolling — 2026-11-15

## Changes

- Coalesce wheel and touch-scroll bursts while a request is in flight instead of queuing every event.
- Continue capturing one preview frame at a time during input, avoiding starvation while the user scrolls.
- Map wheel coordinates to the screenshot viewport; clamp pointer coordinates to valid bounds.
- Support touch swipes and mouse drag gestures. Mouse drags are applied on release.
- Keep drag execution behind session ownership and manual-control gates; validate both endpoints and release the remote mouse even on movement failure.
- Restarted the unresponsive Next development server. The OpenBot computer was not stopped.

## Verification

`LELLA_TEST_BROWSER_PROVIDER=openbot node tests/browser-handoff-ui.mjs` passed against an isolated, real OpenBot Chromium session through Lella's rendered UI and browser API. The chat response is a test fixture; browser frames and actions are real. No user account, authentication provider, payment or model call was used.

Verified nested menu scrolling followed by selecting Provider 14, native Linux scrollbar dragging, mobile touch scrolling, keyboard input, same-task resume, reload during takeover, workspace-owned session handling, no secret in chat, and no page errors or overflow. Screenshots reviewed at desktop 1440px and mobile 360px; tablet 768px also captured.

Slow-network case adds 150 ms per scroll command: 50 wheel events produced 4 remote commands while 9 preview frames continued. Latest run: takeover to first frame 259 ms; six synthetic characters UI-to-browser 199 ms. These are local fixture measurements, not guarantees for external websites.

Baseline OpenBot server-only benchmark: screenshots 15–49 ms, ten characters 73 ms. Payment-field detection and rejection checks passed.

Full regression suite: 276/277 initially passed; the page availability test lost its socket during the server restart. All 16 tests in the rerun of waitlist tests plus the two new drag tests passed. TypeScript passed. Production build passed using the isolated `.next-scroll-verify` directory; that disposable build was removed afterward.

The user's live INPS authentication was not completed or submitted. This verifies the general controls, not INPS login availability or provider response time.

## Reconnected-session correction

A fresh CDP connection can return `null` from `page.viewportSize()` even though the remote page is still live. Manual click, drag and wheel validation previously dereferenced that missing metadata; preview frames also assumed 1280×800. The interaction handler now obtains the live CSS viewport dimensions when metadata is absent, without resetting or navigating the login page. Screenshots use CSS scale and client pointer mapping uses the frame's declared viewport dimensions instead of decoded image pixels. Frame refresh failures and input failures have separate error state, so a successful screenshot cannot erase a rejected input error.

The UI test now creates a genuine second CDP connection after reopening manual control, asserts that viewport metadata is null, and exercises the existing page through that connection. Both local Chrome and OpenBot runs passed. Latest OpenBot measurements: 136 ms takeover to frame; 201 ms for six synthetic characters; 50 wheel events coalesced into 4 remote commands with 9 preview frames during the slow-network case. Native Linux scrollbar drag, nested menu selection and mobile touch scroll passed. Desktop, tablet and mobile screenshots were captured; mobile screenshot reviewed.

Added a unit regression for null viewport metadata covering click, wheel, drag and bounds rejection. All 280 regression tests passed; `npm run lint` (TypeScript) passed.

Safari was inspected, but the live PosteID takeover session was not available in the open Lella view. These results do not establish that the user's live PosteID QR code was reached in Safari. No user login or submission was performed.

## Live Safari viewport correction and verification

Subsequent inspection of the user's actual session reproduced a separate clipping bug: the remote viewport was 1280×800, with INPS already at scrollY 35 on an 835px document. Lella enlarged the image to the available width and clipped its bottom. Forwarding more wheel events to the already-bottomed remote page could not reveal the clipped portion.

Expanded previews now contain the complete remote viewport. Pointer coordinates account for the contained image's actual bounds. When enlarged, wheel and touch input consume local image overflow before forwarding the remaining movement to the remote page. No new animation or authentication behavior was introduced.

Verified in the user's Safari window: opened the SPID provider menu, scrolled to its lower entries, selected PosteID, and observed the complete PosteID login page with its QR code visible. Left manual control open for the user. No credentials were entered and no login or submission was completed.

The local Chrome UI regression passed, including the newly added short-window test that clicks a fixed bottom control, zoomed local scrolling without moving the remote page, nested menu selection, mobile touch, and reconnect handling. Reviewed desktop and mobile screenshots. Measured 154ms takeover-to-frame and 218ms for six synthetic characters; 50 wheel events became four commands with ten preview frames during the slow-input test. These are fixture measurements, not a provider latency guarantee.

All 280 unit/regression tests, TypeScript checking, the mechanical UI audit, and the isolated production build passed. A fresh isolated OpenBot UI run failed during computer startup; it did not reach the scrolling tests. The successful live Safari verification above used the existing user session and was not affected by that startup failure.
