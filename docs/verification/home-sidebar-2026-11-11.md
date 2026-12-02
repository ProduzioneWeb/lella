# Home contextual menu — 11 November 2026

Home now toggles contextual panels beside the current workspace content, instead of replacing chat with a dashboard. Desktop uses a 320px independently scrolling column; below 1100px it uses a native modal drawer. Weather remains first when present. Existing Home URLs open the main chat and menu. Workspace data scopes and mounted chats remain intact.

Verified with `node tests/home-sidebar-ui.mjs`: 1440px side-by-side bounds and full-height alignment; collapse/expand preserves draft and route; 768px/360px drawers; Escape and trigger focus restoration; no mobile horizontal overflow; mobile drawer axe WCAG A/AA checks; Personal/Business panel isolation; legacy Home route; new-panel action from a project chat opens main composition and preserves the project draft on return. No runtime errors. Weather and project fixtures were synthetic; no agent request, SMS, purchase or external booking was executed.

Screenshots: `output/home-sidebar-review/desktop-1440.png`, `tablet-768.png`, `mobile-360.png`, `mobile-chat-360.png`. Independent visual review: ship, no blocking findings after correcting inherited sidebar offset and project panel-action routing.

`npm test`: 260 passed. `npm run lint` (TypeScript): passed. Production build with `LELLA_BUILD_DIRECTORY=.next-calm-build npm run build`: passed. Impeccable mechanical scan: no findings. Navigation changes are deliberately instant; no new motion was introduced, and inherited reduced-motion rules remain in force.
