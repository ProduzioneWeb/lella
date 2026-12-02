# App workspace preview

New /app route implements the user's desktop three-column workspace and mobile Home/Chat/Progetti references. It is an explicitly labeled local demo, not a signed-in service. Existing landing and waitlist logic are unchanged. No actual location lookup, weather feed, external website execution, messages, audio, account or database writes occur.

Implemented local view switching, project search and active/completed/all filters, native project dialog with Escape support, chat message submission with explicit demo response, notes checkboxes/addition, and quick-action handoff to chat. All data is fixture data and resets on reload. Browser preview is HTML with existing artwork, not a live external browsing session.

Visual review at1440px and360px: no horizontal overflow; scoped text colors and typography isolate the app from the landing theme; browser preview, notes, context rails and project progress remain readable. Corrected mobile header to a deliberate two-row grid with new-chat control alongside segmented navigation. Only existing token-based transform hover feedback is animated, gated by fine pointer and no-preference. Progress fills are static transforms. No added autoplay or continuous animation.

Browser checks passed project filtering, dialog opening/Escape, note creation, local chat response, overflow and scoped axe WCAG A/AA (zero violations). Production compilation and TypeScript lint passed. Final regression tests and screenshots follow the small header correction.
