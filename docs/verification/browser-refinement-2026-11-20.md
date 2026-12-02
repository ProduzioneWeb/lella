# Browser window and sidebar refinement — 20 November 2026

Implemented against the latest screenshot and DESIGN.md. Existing brand assets, workspace separation, connected services and backend actions are retained.

## Changes
- One opaque toolbar with actual hostname, readable state, zoom/fit and reduce controls. Removed duplicated site toolbar.
- Explicit “Termina sessione” footer action distinguishes termination from reducing the window. The footer never overlays the remote viewport.
- Centered fitted remote image; pointer calculations include both letterbox offsets. Native zoom panning and remote wheel routing preserved.
- Failed frames dim the cached image and label it as the last available preview, offer connection retry, disable remote input and handback. Current manual control revision must be observed before handback enables.
- Sidebar controls stay visible; weather reading no longer has a nested box. Tighter shared spacing, unclipped panel options, wrapped headings, retained weather-first order and responsive Home drawer.

## Verification
- Isolated fixture `node tests/browser-refinement-ui.mjs`: passed at 1440×900 and 360×900. Centered click coordinates, remote wheel dispatch, keyboard escape, disconnected input rejection, disabled handback, reconnect, nondestructive collapse and same-session resume. Mobile Home drawer open/close passed. No page errors or horizontal overflow.
- `node tests/browser-handoff-ui.mjs`: passed against a disposable real local browser. Nested provider-menu scroll and selection, scrollbar drag, touch swipe, bounded wheel queue, typing, Enter, reload while in manual control, stable viewer and same-task resume. 50 wheel events became 4 remote commands, with 10 preview frames during the delayed-input test. First interactive frame: 89ms in this local fixture; not a live INPS performance claim.
- `node tests/browser-control-formats.mjs`: passed, including distinct icon-only PDF links, row context and stale-control rejection.
- Typecheck (`npx tsc --noEmit --incremental false`) passed. This repository's lint script is TypeScript checking, not a separate ESLint configuration.
- Regression suite: 365 tests total. Initial post-interruption run passed 346; 19 HTTP tests ran before the server was ready and failed ECONNREFUSED. Reran `browser-api.test.mjs`, `chat.test.mjs`, `waitlist.test.mjs`: all 19 passed. No unresolved regression failure.
- Production build with `LELLA_BUILD_NO_CACHE=1 LELLA_BUILD_DIRECTORY=.next-refinement-verify npm run build`: passed. Live development server remains separate on port 3000.

## Independent critique and motion review
Two isolated reviewers examined screenshots and source. Technical detector returned zero findings for browser-panel.tsx and local-browser-view.tsx. Both reviews caught a higher-specificity legacy rule forcing 10px status text; fixed with scoped expanded-window selectors. Design review also caught the ambiguous X termination control; replaced with visible text. Confirmation screenshots inspected after fixes.

| Before | After | Why |
| --- | --- | --- |
| Glass toolbar controls inherited old chrome | Opaque toolbar with quiet controls | Separates the remote page from the conversation |
| 10px status override | Shared 12px state text with wrapping | Readable manual/connection state |
| Hover-revealed sidebar collapse | Always-visible control | Discoverable by touch and keyboard |
| Potential inherited transitions | Instant control, frame, focus and collapse changes | Frequent operations must not delay feedback; reduced motion preserved |

No new animation or animated layout. Questions skipped: user requested implementation and fixes, not an additional design approval cycle.

Screenshots in `output/playwright/browser-refinement/`: 1440-chat, 1440-manual, 1440-offline, 360-chat, 360-manual, 360-offline, 360-sidebar. They use explicitly synthetic data and are not evidence of INPS success.

## Live INPS limitation
The last private job check still showed zero saved downloads and a repeated-page-state error. The Safari window menu no longer showed Lella; further inspection of the unrelated signed-in window was blocked by automatic approval review. The user has been asked to reopen the original Lella chat. The computer-use tool subsequently became unavailable. Actual F24 retrieval and rendering remain unverified. No payment was made, and no document was fabricated.

WebKit compatibility follow-up: `LELLA_TEST_UI_ENGINE=webkit node tests/browser-handoff-ui.mjs` passed after installing the official Playwright WebKit runtime. Nested menu scrolling/selection, scrollbar drag, touch swipe, typing, reload, stable viewer and same-task resume all passed. 50 wheel events became 4 commands with 9 preview frames; interactive-frame timing was 84ms locally. One expected intercepted-fetch cancellation occurred during reload and was counted separately; zero interaction errors. This tests WebKit, not the user's native Safari/INPS session. Final typecheck passed after restoring the generated type reference to the active `.next-calm` preview.
