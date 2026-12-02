# Browser PDF recovery — 15 November 2026

## Observed failure
The live remote browser had the INPS Cassetto page open and a second tab on download.inps.it. The latter reported application/pdf but rendered a blank viewer. No document contents or signed URLs were printed. This establishes a PDF preview failure; it does not establish successful retrieval of the F24.

## Implementation
The expanded local/OpenBot/Orgo browser shows “Scarica il PDF” only when its current observed document is a PDF. The authenticated, workspace-scoped browser endpoint retrieves that exact URL through the existing browser context's request client, validates the public destination, refuses redirects/non-PDF responses, checks PDF magic and the existing 5 MB attachment limit, and saves bytes through the existing encrypted owner-scoped attachment store. A normal browser download follows. No LLM receives the document or credentials. Identical content is deduplicated per owner; reused URLs are fetched again to avoid returning stale statements.

## Verification
- 8 focused backend tests pass: concurrent retrieval, owner isolation, HTML/login, redirects, invalid PDF, oversized data, URL validation, navigation changes and changed content at a reused URL.
- Regression suite before the final content-deduplication regression addition: 296 passed, zero failures.
- Real Chromium plus a local cookie-protected HTTP PDF fixture: actual PDF detection, authenticated retrieval and byte-for-byte preservation passed. Only attachment storage is substituted in this transport test.
- Browser UI fixture at 1440px and 360px: expanded download control produced a real browser download event with the expected filename and no download error. No horizontal overflow. Screenshots: output/playwright/pdf-download-1440.png and pdf-download-360.png. Endpoints and preview content in these UI checks are fixtures, not INPS evidence.
- Typecheck/lint and isolated production build passed. The development server was not restarted.
- Existing visual tokens reused; no new motion. Download control has pending/disabled state and errors use the existing alert region.

## Remaining limits
Actual INPS PDF bytes were not retrieved: its remote CDP endpoint stopped accepting connections during diagnosis. The remote browser was not restarted or replaced and no form was submitted. The real INPS download remains unverified. A PDF requiring a non-repeatable POST, an expired one-time URL or extra request headers can still fail; the UI reports failure rather than claiming success. Large responses without Content-Length are buffered by Playwright before the size check.

Disk exhaustion was also observed. Only regenerable build/npm caches were removed; approximately 2.7 GB became available. No user documents, installed dependencies or browser profiles were deleted.
