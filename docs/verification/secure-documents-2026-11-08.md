# Secure document transfer and remembered details

Implemented native file-field detection → protected upload card → multipart endpoint → exact live field binding → setInputFiles → verify browser attachment → same-task resumption. No final form submission. Same-origin HTTPS destinations only; owner/task/page/field identity checked. PDF/PNG/JPEG signature, accept and size checks. Buffers cleared after use. No chat attachment/model ingestion path.

Remember checkbox saves allowlisted identity/contact values in the existing encrypted owner store, scoped to portal origin. Subsequent scans fill valid empty matching fields. Email confirmation aliases reuse email; OTP, password, payment, doctor preferences and arbitrary zone labels excluded. Existing invalid values stay available for correction.

Verified: synthetic browser profile/document test; desktop1440/mobile360 real UI with multipart route and fixture portal; personal-details/SMS/OTP regression; 230 existing tests; TypeScript and production build. No actual identity files uploaded and no government application submitted. Browser FileList acceptance is verified; portal-side asynchronous upload processing remains subject to its later validation, not claimed completed.

UI audit: existing secure card tokens, visible field labels and destination, file constraints, native keyboard controls, no new motion; existing reduced-motion treatment retained. Screenshots under output/playwright/documents-*.png. Native file button follows browser locale. The older product context schema remains unchanged (out of scope).
