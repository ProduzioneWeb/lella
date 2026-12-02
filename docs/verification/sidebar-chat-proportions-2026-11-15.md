# Sidebar and chat proportions — 15 November 2026

Restored the desktop contextual Home column when returning from the drawer breakpoint. Added a persistent, keyboard-operable header toggle. Conversation and composer share a 520px usable column, centered beside the 28vw sidebar (320–440px). Mobile retains its Home drawer. Brand and live data integrations are unchanged.

## Visual and interaction verification

Playwright's existing workspace fixture ran against the local app with API responses intercepted; no paid agent calls or real submissions. Inspected screenshots at 1440, 768, and 360px. Checked desktop sidebar bounds, collapse/reopen using Enter, narrow-to-wide resizing, composer width, horizontal overflow, secure modal fields, browser expand/reduce, mobile Home drawer, and new-panel flow. Passed.

Screenshots: `output/playwright/workspace-reference-{1440,768,360}.png`, `output/playwright/sidebar-correction-360.png`.

## Design and motion audit

| Before | After | Why |
| --- | --- | --- |
| Conversation stretched across available viewport | Shared 520px conversation/composer token | Match reference reading density |
| Desktop panel stayed closed after narrow viewport | Reopens at desktop breakpoint; visible header toggle | Keep contextual panels accessible |
| No new motion required | Instant layout and toggle; existing reduced-motion rules retained | Avoid animating layout or delaying frequent navigation |

Impeccable detector returned no findings for changed UI files. Visual critique: readable sidebar cards, bounded text measure, no clipping at tested widths. Existing mocked browser placeholder is test data, not a claimed external task result.

## Checks

- `node tests/workspace-reference-ui.mjs`: passed.
- `npm test`: 280 passed, 0 failed (localhost access required).
- `npm run lint` / TypeScript: passed.
- Production Next.js build: passed using isolated output; temporary build output removed afterward.

The HTTP 429/provider and expired INPS session issues are separate and are not fixed by this layout change.
