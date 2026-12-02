# Continuous client implementation

The Next.js client at `/app` runs responsively in desktop and mobile browsers. It is not a compiled iOS or Android application.

Implemented: continuous main conversation, independent project conversation IDs, draft promotion on rename/first message, desktop rail/mobile project list, local message persistence and cross-thread search (Cmd/Ctrl+K), multiline composer (Enter/Shift+Enter), concurrent requests, reply quotes, task/error cards, browser live preview, copy/reply/context actions, typed results, product tiles, expandable summaries, light/dark themes, offline indication, ordered profile menu and disconnected Home panel states. Project files use IndexedDB, limited to 10MB each, and download as actual files. They are not yet model attachments.

Persistence is browser-local, not authenticated account storage. Hidden thread instances remain mounted so switching views does not cancel a request. The owner-cookie bootstrap promise is shared to avoid parallel initial requests creating different owners. Global agent memory remains server-side and owner-scoped.

Not implemented: native app builds, native autofill/sheets, push delivery, account-wide sync, production authentication/sign-out/2FA, OAuth connection flows, credential/card vault, scheduled task service, real Home panel refresh/weather source, payment executor/approval transitions, flight-specific order layouts, screenshot feedback upload, and account memory editor. These require additional work; menu states explicitly describe unavailable services. No secret-entry form or fake payment success is exposed.

Verification: `tests/client-ui.mjs` uses an intercepted response fixture to test persistence, project isolation, rename, search, theme switching and 1440/360 layout. Existing chat result tests cover concurrent replies and quotes. Provider/API and reasoning regression tests remain separate. Marketing pages and the disabled waitlist are unchanged.

## Home panels extension
`components/home-panels.tsx` owns persisted panel ordering, dismissal, visibility, client-side cadence, building/updating/error states and responsive sidebar/dialog presentation. The `lella-panel-request` event hands requests to the existing main AgentThread; completion returns `lella-panel-result`. Initial requests are visible in chat, refresh messages are retained as context but hidden from the rendered thread. Previous results survive failed updates. Browser-only scheduling is disclosed in every card. Source attribution only uses URLs returned in link/comparison cards; it does not invent a provenance URL for plain prose. Account templates and background server refresh remain unconnected.
