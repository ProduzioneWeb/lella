# Doctor selection follow-up routing fix — 2026-10-25

Reported behavior: after “ok vai selezionali per me”, the assistant said it could not resume ASST and asked for a screenshot.

Code inspection found two relevant gaps (the screenshot alone cannot establish whether the original browser session still exists):
- Explicit short imperatives only inherited a service task when the preceding assistant text ended in a question. The reported follow-up did not match the initial-request classifier.
- Replies classified as questions skipped browser execution checks, including requests to provide screenshots or navigate manually.

Changes:
- Recognize explicit continuation imperatives against recent administrative-service context. Informational queries, revocations and unrelated acknowledgements do not inherit action intent.
- Normalize context/public-text planning to action for these requests.
- Reject screenshot/manual-navigation handoffs and unsupported session-resume claims until the current turn obtains a browser-worker result. Invalid tool arguments do not count.
- Include saved task start URL, timezone and budget state in the owner-scoped model context, so it can call the existing task accurately.

No lost browser session is silently replaced; no doctor is chosen or enrollment submitted by this patch. Authentication and final-submission approval remain enforced.

Validation: 169 automated tests passed. Actual chat route → planning → real fixture browser → authentication → same-task resume → verified chat answer passed. This does not verify live ASST availability or enrollment.
