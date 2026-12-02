# Document navigation and browser continuity

Implemented the scoped ideas from `design/references/2026-11-22-60fps-ai.md` against the tokens and interaction rules in `DESIGN.md`. Approved assets, existing document endpoints, source metadata and backend behavior are preserved.

## Changes

- Document/link collections have a quiet count header. Overflowing mobile collections expose current/total and 44px previous/next controls. Native scroll, keyboard focus, arrows and Home/End update the position. Reachable targets are clamped at the end of the rail; collections without overflow hide pagination.
- Actual PDF covers fade in when rendering completes. Open and Download remain immediately usable, side by side.
- Browser status updates use an interruptible 160ms opacity transition. Initial render, hidden labels, keyboard interaction and reduced-motion preference skip the effect. The remote viewer stays mounted through expansion and collapse.
- Native dialog close events no longer close a newly reopened dialog or steal focus from another control.

## Motion audit

| Surface | Decision | Verification |
| --- | --- | --- |
| Browser status | Opacity only, existing duration/easing tokens, retarget current opacity | Recorded Web Animations calls assert opacity keyframes and 160ms duration |
| PDF cover | One opacity reveal after actual render | Screenshots show rendered local PDF pages; reduced-motion override disables animation |
| Rail controls / keyboard | Instant movement; preserve native scrolling | Counter, boundaries, arrows, Home/End, focus and wheel checks pass |
| Browser viewport / takeover | No added animation or remount | Same DOM viewer survives collapse/reopen; input and handback checks pass |

## Validation

- `npm test`: 365 passed, zero failed.
- `npm run lint` (the repository's TypeScript no-emit check): passed. This project has no separate ESLint command.
- Production build with isolated `.next-refinement-verify` directory and cache disabled: passed. Development type references restored afterward.
- `tests/preview-stacks-ui.mjs`: passed at 1440, 768, 640 and 360px, including exact PDF download bytes, inline open, cover failure fallback, light theme, native scrolling and mobile navigation.
- `tests/browser-refinement-ui.mjs`: passed at 1440 and 360px, including delayed takeover, offline input blocking, reconnection, same viewer, handback, keyboard focus and reduced-motion suppression.
- `tests/browser-handoff-ui.mjs`: passed in Chromium and WebKit. Nested scrolling, option selection, scrollbar drag, touch swipe, input, reload during manual control and same-task resume verified. Fifty rapid wheel events produced four remote commands in each run.
- Screenshot review: desktop, tablet, mobile and 640px rail edge case inspected. Independent design and technical critiques completed; the 640px counter finding was corrected and rechecked, with no remaining scoped findings.
- Existing local app opened successfully at `http://127.0.0.1:3000/app`.

Logs are in `output/verification/60fps-*.log`. Preview screenshots are in `output/playwright/preview-stacks/` and `output/playwright/browser-refinement/`.

## Limits

Document and browser previews use isolated synthetic data, including a locally served PDF with verified download bytes. This pass does not establish that expired INPS authentication recovered or that live INPS F24 documents were downloaded. WebKit coverage is automated engine coverage, not a new native Safari/INPS test. No measured production frame-rate claim is made.
