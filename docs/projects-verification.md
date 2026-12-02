# Projects workspace verification — 23 October 2026

Scope: project directory, project detail, independent chat routes; existing glass identity retained. Project metadata stays in browser storage, conversation persistence uses the existing owner-scoped thread API. Legacy project IDs continue to identify their original chats.

Verified in isolated Chromium at 1440×1000 and 360×800: directory has no chat composer/log; project creation; two independently named chats; separate drafts survive navigation; legacy history remains; reload; browser Back; project rename; missing-project recovery; no horizontal overflow. API fixtures isolate this UI test from user data and AI spending. Existing server/API regression tests run separately.

Screenshots: output/playwright/projects-desktop.png, projects-mobile.png, projects-directory-mobile.png.

Impeccable audit/critique: clear folder → chat hierarchy and one primary creation action; labeled native forms, links and visible focus; readable theme tokens; long names wrap; responsive single column. Desktop and mobile screenshots reviewed. No blocking findings in the changed surface. Automated Impeccable engine unavailable; manual checks used.

Motion review:
| Before | After | Why |
| --- | --- | --- |
| Navigation state without a route | Immediate route navigation | High-frequency navigation should not wait for an animation. |
| New project rows | Pointer-only transform press, 160ms; disabled for reduced motion | Feedback without layout animation or keyboard delay. |
Verdict: Approve for this scope. No entrance choreography or continuous animation added.

Validation: 127 regression tests pass; production build and TypeScript/lint pass. Browser test uses Playwright Core, consistent with the repository's existing integration scripts. No model calls or external form submissions in this test.

Immediate-chat follow-up: removed the naming prerequisite. Tested creation from the project page and from an existing conversation, empty second chat, first-message title with fixture transport, separate drafts, and persisted chat list. No AI credits used by title generation. Project chat layout reserves viewport space for the composer. Existing tokens and immediate navigation retained; no additional animation. Desktop and mobile captures reviewed.
