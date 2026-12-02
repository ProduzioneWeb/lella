# Milan doctor discovery fix — 2026-10-24

The reported chat repeated blocked web-fetch links rather than retrieving candidates. The official Comune di Milano CKAN datastore is reachable from the server. Added the read-only `milan_doctors` adapter and planning guidance to use it with the user's postcode. Read adapter source URLs now enter the existing grounding ledger, permitting evidence-backed answers and subsequent browser verification.

The adapter uses an exact official HTTPS endpoint, bounded rows and timeout, no redirects, validates Milan postcode, filters inactive records, excludes birth dates, and returns explicit unverified availability. Multiple offices for the same doctor remain distinct. No nearest-office ranking is asserted from postcode alone.

Live adapter execution for CAP 20146 returned 30 active doctor-office records. Typecheck and all 152 tests passed. This verifies directory retrieval, not model route selection in a live chat or successful enrollment. ATS/FSE availability and final enrollment must still be verified separately.

## Follow-up routing correction

The user reproduced the failure after the adapter-only fix. Registration and prompting alone allowed a generic web plan to bypass the adapter. Doctor-related preparation now retrieves the official records when the user has explicitly provided a Milan postcode, regardless of generic route selection, and passes them in the preparation tool result. The registered-capability description was also missing the new adapter and is corrected. A chat POST regression with a mocked planner choosing generic search verifies that the next model call receives the records exactly once. This test does not prove the live model's final response or enrollment.

Live rebuilt POST `/api/chat` with an isolated test owner and request “Elencami 3 medici di base nel CAP 20146…” returned HTTP 200 and a sourced table containing Filomena Barbato, Manuela Gasperini, and Pasquale Giordano, explicitly marking availability unverified and no enrollment. An initial request using the spelled-out count “tre” failed an existing numeric-filter parser validation before lookup; that separate limitation remains. All 154 regression tests and production build passed. Removed only disposable caches from the three builds created during this work after a disk-full warning. Running build: `.next-doctor-routing`.
