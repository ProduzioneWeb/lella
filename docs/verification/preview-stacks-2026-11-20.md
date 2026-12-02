# Link and document preview stacks — 20 November 2026

Implemented the supplied visual reference with reusable image/first-page cards, a two-card desktop fan, upright mobile snap rails, original filenames and source metadata, and explicit open/download actions. The design tokens and responsive/motion contract are in DESIGN.md.

## Verified

- `npm test`: 359/359 passing, including public-address validation and malformed redirect rejection. The initial sandbox run could not connect to localhost; the permitted local-network rerun passed.
- Production build passed in isolated `.next-pdf-verify`; the live development server was left running.
- TypeScript (`npm run lint`) passed. This repository uses that script for its lint/type check; no separate ESLint configuration is present.
- Chromium UI fixture: desktop 1440, tablet 768, mobile 360; real first-page PDF canvas rendering, website image previews, native horizontal wheel scrolling, second-card keyboard focus/elevation, both cards upright under reduced motion, light theme, original-byte download, inline PDF open, and external link destination.
- Missing website metadata and malformed synthetic PDFs render labelled fallbacks; file download actions remain available.
- Geometry assertions catch the legacy absolute-overlay and horizontal-link CSS collisions found in the first screenshot pass. Mobile cards must align upright without overlap and the document must not create page-wide horizontal overflow.
- Isolated visual review found no remaining blocking issues after fixes. Impeccable detector returned zero findings for the two edited TSX components. Manual review found and resolved malformed redirects escaping the promise and selector specificity defeating second-card focus/reduced motion.
- React review: PDF code/worker loads lazily; fetch cancellation and observer/document cleanup are present; components are module-level, link fetch function is stable by workspace, metadata cache is bounded/per-owner, routes authenticate, no document bytes cross to an external preview service.

## Motion review

| Before | After | Why |
| --- | --- | --- |
| Second-card sibling selector overrode focus/reduced-motion reset | Equally specific focus/hover and reduced-motion rules, verified for both cards | Keyboard elevation works instantly and reduced-motion cards remain upright |

Approve for the scoped change: hover is fine-pointer-only, interruptible, transform-only at 160ms with the shared easing; keyboard focus has no transition. Native touch scrolling has no drag interception.

## Evidence and limits

Screenshots: `output/playwright/preview-stacks/desktop-links.png`, `desktop-documents.png`, `tablet-documents.png`, `mobile-links.png`, `mobile-documents.png`, `light-documents.png`. Clean card crops: `links-cards.png`, `documents-cards.png`.

All files, external pages and website images in the UI test are explicitly synthetic. An isolated browser context proxies static application assets without production cookies and intercepts APIs. No real Safari or authenticated INPS session was accessed by this design verification. Native Safari, screen-reader use, password-protected PDF fallback and physical touch gestures were not tested in this pass. Real INPS F24 retrieval remains unverified; these screenshots are not evidence of retrieved F24s.
