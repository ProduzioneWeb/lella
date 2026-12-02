# Chat response layer

The agent ends each request with `deliver_response`. Its private notes are validated and stored before a public reply is emitted. The frontend receives only typed sends, never the notes. Follow-ups receive relevant owner-scoped notes and prior card contents on the server.

- Plain bubbles: single paragraph, maximum 50 words, no headings, lists, bold or URLs. Validation failures are returned to the model for repair instead of truncating facts.
- One answer envelope per request ID, with at most two bubbles for separately asked subjects. A question marks the request awaiting input; a follow-up can resolve it explicitly. Corrections reference an existing answer and render beneath it.
- Request IDs, an idempotency ledger, and per-request streaming status support independently completing requests. Failures stay attached to their request and have a retry action. There is no global composer lock.
- Supported renderers: actionable links, comparison tables, product tables with separate photo/price columns, images, Markdown summaries, copyable templates, code, order summaries, files and pages.
- External links must have been observed in the request or prior evidence. Unverified product photos become blank placeholders. No image search is currently connected, so image cards cannot be fabricated.
- `create_artifact` creates real owner-scoped CSV, TXT, JSON and HTML deliverables. Static HTML pages run with CSP sandbox, no scripts, forms, external resources or network. PDF/XLSX generation is not installed; the model must not claim those formats.
- Order cards display merchant facts; payment approval is intentionally unavailable until a trusted checkout executor provides an order revision and authorization flow. Model-generated approval IDs are discarded.

## Local-preview limits

The ledger, hidden notes and artifacts are server memory, capped and expired after 24 hours. They do not survive a server restart or span multiple server instances. Production needs authenticated users and a persistent store before deployment. Existing local-origin restrictions remain. Source assertions and card choice are model decisions; structural validation does not independently establish factual truth or verify every requested comparison is exhaustive.

## Verification

`npm test`, `npm run lint`, `npm run build`. `node tests/chat-results-ui.mjs` uses fixtures for parallel completion, threading, product placeholders and responsive tables. `node tests/chat-results-live.mjs` is an opt-in real provider check and incurs usage.

## Content-specific results (November 2026)

The existing `deliver_response` renderer also accepts:

- `discovery`: `title`, `items[{title,description,link:{label,url},photo?}]` for up to six researched resources. Every source must be observed and retrieved; imagery must belong to that exact source page.
- `facts`: `title`, `source:{label,url}`, `items[{label,value,detail?}]`, optional `detail`, for up to six compact facts from one retrieved source. Freshness and uncertainty belong in the sourced content, never an invented badge.
- `schedule`: `title`, `items[{title,when,location,price?,link:{label,url}}]` for up to six dated options. “Scegli” sends the full option back into chat as a preference; it does not execute a booking or bypass the existing execution approval.

Comparisons with numerical hard filters still require table/products. These types cannot provide an approval ID, confirmed status, receipt or QR code. The trusted `BrowserApprovalCard` renders confirmation references only from executor state; its approval/cancellation handlers are unchanged. Download links still require registered artifacts. No ticket or QR-generation capability is introduced by this visual update.

`tests/rich-results.test.mjs` checks validation, source retrieval, image ownership and filter enforcement. `tests/rich-results-ui.mjs` exercises the actual chat UI with clearly synthetic response/approval fixtures and captures desktop, tablet and mobile screenshots. It does not call a paid model or make a real booking/payment.
