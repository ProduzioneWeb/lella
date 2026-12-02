# Landing-page capability audit

Status: **not ready to claim that every advertised task works end to end**.

Scope: the personal/business scenarios in `components/task-carousel.tsx`, the feature lists and four-step journey in `components/landing.tsx`, memory/agent claims, passport demo, and Watch preview. The landing page already labels its scenarios illustrative and in development. This audit does not remove those qualifications or change marketing copy.

## Verified and repaired in this pass

- Real local chat API/model checks delivered an email draft, a commercial proposal and a weekly plan. These checks establish response delivery, not that an email was sent or a calendar event created.
- CSV generation initially failed because local file creation was classified as an external action. Added the `artifact` route, which can create a real file without requiring browser navigation.
- The next real download check exposed a hostname mismatch (`localhost` versus `127.0.0.1`) that loses the owner cookie. Artifact links now use the validated request origin.
- Approval hashes previously covered page text but omitted form values. They now cover form state across frames, including recipients, selections and checkboxes. A real Chrome fixture verified that edits invalidate the digest and an unchanged page stays stable. Raw values are not logged or sent to the model by this hash function.
- The assistant now receives explicit implementation limits so it does not present local file storage, drafts, public-data adapters or demos as connected services.
- A scenario-coverage regression test requires an inventory entry for all 14 carousel scenarios.

Final validation: production build and TypeScript checks passed; the regression suite passed 115 tests, and the subsequently added landing-coverage test also passed. The final real-model CSV check passed creation, authenticated download and rejection of unauthenticated access. The local preview is running the fixes.

## Release blockers

1. **Public access:** chat and associated APIs intentionally permit only the local preview. Production authentication, account provisioning and multi-user authorization must be implemented and verified before external users can use the app. Removing the localhost guard alone is not a fix.
2. **Voice and uploaded documents/photos:** chat accepts text. Project uploads remain a local archive that the assistant cannot read. Implement owner-scoped upload ingestion, supported-format parsing, image interpretation, deletion, and voice transcription with consent/error handling.
3. **Connected tools and outreach:** there are no user email/calendar/CRM connections. Drafting works; sending and calendar writes need actual authorized integrations, bound approvals, duplicate prevention and verified results.
4. **Transactions:** generic browser automation and playbooks are not proof of completed passport appointments, residency declarations, medical appointments, restaurant bookings, travel bookings or marketplace listings. Each supported service needs an authenticated acceptance test from request to receipt, including error/recovery cases. Physical government appointments cannot be completed online by Lella.
5. **Apple Watch:** the website shows a development concept. No paired watchOS client is implemented.
6. **Business spaces:** separate threads/local owner storage are not organizational tenancy or team roles.

## Practical service acceptance criteria

| Claim | Evidence required before marking complete |
| --- | --- |
| Change residency | Correct official workflow, user authentication, required evidence/uploads, review, approved submission, official receipt |
| Passport / identity card | Correct jurisdiction, real available appointment, authenticated booking, confirmation; clearly identify any in-person requirement |
| Choose a family doctor | Correct regional service, user eligibility/details, available doctor, reviewed selection, official acknowledgement |
| Appointments / restaurants | Actual availability, correct date/party/service, price/cancellation conditions if applicable, approved booking, confirmation |
| Flights / hotels / shopping | Current availability, full price and conditions, exact approval, order/booking reference and receipt |
| Sell an item | User-provided photos and description, marketplace authentication, listing preview/approval, published listing URL |
| Research / leads / suppliers | Verified sources and dates, matching user constraints, no invented contacts, prices or market figures |
| Documents / reports | Actual provided content consumed, correct results, downloadable artifact, owner isolation |
| Email / calendar / outreach | Authorized account, exact recipient/event/content review, successful provider response, duplicate prevention |
| Memory / spaces | Owner isolation, edit/delete verification, production authorization and any advertised team-role boundaries |

SPID/CIE federation registration is **not a prerequisite for every browser-assisted task**: users can authenticate directly with the official service and Lella can resume the same supported browser session. Directly offering SPID/CIE login to Lella or consuming protected wallet interfaces is a different integration and requires its applicable onboarding. Site compatibility still needs individual verification.

## Reproduce

- `npm test` — regression suite; local HTTP tests need the preview running.
- `npm run lint` — TypeScript validation.
- `npm run build` — production build.
- `node tests/approval-form-state.mjs` — real Chrome form-state check.
- `node tests/marketing-live-check.mjs` — isolated real-model checks; consumes model credits; does not send external messages, book or pay.
- `CASE=report-file node tests/marketing-live-check.mjs` — targeted real CSV/download/owner-isolation check.
- `npm run verify:marketing` — lists capability gaps and intentionally exits 1 while any capability lacks production evidence. This is an explicit readiness command, not an automatically installed deployment gate.

Machine-readable inventory: `lib/marketing-capabilities.ts`. Live local evidence: `output/verification/marketing-live*.json` (ignored by Git). Local tests do not substitute for real-service completion evidence. No real payments, bookings or official applications were submitted during this audit.

## Implementation update — 23 October 2026

- Added encrypted owner-scoped file uploads/downloads/deletion and actual model attachment blocks. A real CSV → model test passed (37 + 48 = 85); anonymous download rejected. PDF and image block transport covered by unit tests, not yet real-model quality benchmarks.
- Added editable browser dictation with permission/error/unsupported handling. Browser fixture verifies no auto-send at 1440/360px. Real microphone recognition remains untested. Fixed Permissions-Policy to permit same-origin microphone access.
- Added verified Supabase session integration, isolated owners and public-origin guards. No public domain or Supabase public key configured, so real public signup/login remains untested.
- Added Gmail/Calendar OAuth, encrypted token refresh/revocation, reads and exact-action approval for writes. Mocked Gmail tests verify isolated owners, exact recipient/body, duplicate prevention and uncertain-send blocking. No real account connected or email/event sent.
- Added native Watch client and server pairing/chat endpoints. Xcode simulator-SDK build succeeded. Pairing/revocation tests pass, including revocation of evicted devices. No watchOS runtime installed, no physical-device verification or distribution.
- Preserved local legacy file archive access; migration is explicit and local-mode only. Added owner-bound download links and removal of deleted attachments from the draft.
- 123 regression tests passed; TypeScript check and production build passed. New desktop/mobile screenshots inspected: no horizontal overflow, controls and filename remain visible. New controls have no decorative motion; existing reduced-motion behavior preserved. React review: server tokens stay server-only, event listeners cleaned up, type-only shared imports, and network errors remain visible.

These changes do not establish that every landing claim is true. Government submissions, external document upload, travel/restaurant/marketplace transactions, account activation and Watch device testing still need implementation or real-service evidence. See `docs/integrations/public-activation.md` for configuration dependencies. Landing copy was not changed.
