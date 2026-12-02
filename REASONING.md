# Agent reasoning loop

The existing Next.js/Anthropic agent now requires a structured preparation stage before tools can execute. Tool choice is `auto`: the configured model rejects forced `tool`/`any` selection. The server still enforces sequence and validates each call.

## Implemented

1. **Whole turns.** The composer batches messages arriving within 400ms. Every message is classified; a turn carries all message IDs. Later conflicting numeric filters supersede earlier ones. The result acknowledges a changed instruction. Separate turns can continue concurrently.
2. **Running-work control.** Corrections cancel their named running request. An unambiguous correction with one active request can cancel it immediately. Explicit recognized permission removals cancel earlier work before model classification; other formulations are applied when classified. Revoked tool categories remain forbidden in the conversation. Pending browser navigation is closed on abort. Already completed external work cannot be undone.
3. **Memory.** Owner-scoped local files hold exact user quotes, subject/place/person/occasion, fact kind and source ID. Search runs before planning. A different scope is returned as non-applicable, requiring a question before reuse. Memory writes reject inferred facts, credential/identity-document content and obvious one-off wording. The model is instructed to save only durable facts before delivery, not procedure or expired state.
4. **Clarification.** Preparation records at most three material gaps. Dependent tool work and final results are blocked until a question is answered, or a gap is explicitly resolved from matching memory/current-turn text. Facts that can be looked up should not become preference questions.
5. **Playbooks.** Application-owned research, booking, shopping, sign-in, verification, payment, outbound, coding and delivery procedures load before planning. Page contents cannot install playbooks or grant permission.
6. **Planning and delegation.** Existing cost ladder remains. An unknown deliverable permits one discovery search. Read-only independent named/observed sites can then use up to six research workers; no same-host race or recursive delegation. A worker has its own reasoning loop, bounds and deadline. Browser sessions still serialize per site/account. Each independent user request lands separately; a single comparison request waits for its bounded target set.
7. **Grounding.** Search URLs are leads, distinct from retrieved pages. Sourced facts and comparison rows require actual page retrieval; order cards need merchant evidence. Retrieval timestamps stay in private notes. Numeric/type filters are checked against comparison columns and must agree with the quoted user constraint. Insufficient counts need disclosure rather than invented rows.
8. **Dates.** Relative dates and zone conversion use a clock-backed tool. Local wall times are resolved through IANA zone data, with DST gaps/overlaps returned as clarification requirements. No guessed UTC offsets.
9. **Actions and failure.** Undeclared or consequential integration effects are denied. A failed approach cannot repeat blindly; two failed approaches block that target while unrelated work can continue. Results retain the existing typed-card delivery. Superseded work cannot deliver stale results.
10. **Remarks.** A remark-only turn can save a durable fact and close silently via `finish_turn`, with no unnecessary bubble.

## Limits and deployment requirements

This is a local single-server implementation. Memory and permission rules persist under `.local/` in owner-hashed files (private directories/files); chat evidence/artifacts and active jobs remain process-local. There is no durable job queue or distributed lock. Authentication and a multi-user database are still needed before deployment. No publication was performed.

Natural-language classification, materiality, domain matching, exact context interpretation and which facts are durable still depend on the model. Structural and numeric checks do not prove arbitrary prose true or guarantee every omitted constraint was detected. Scope matching is deliberately conservative. Local memory does not yet have a user-facing review/delete interface; inferred facts are rejected rather than persisted.

Payment, outbound messaging, public posting, binding submissions, destructive changes, credential vaults and repository execution are **not connected**. Existing payment policy and the new gates do not pretend these executors exist. They require trusted, exact-action approval wiring before activation. Research workers are read-only and can incur multiple model calls; never use them just to find direction.

## Verification

- `npm test`: pure reasoning, memory, time, grounding, filter and permission checks plus existing API regressions.
- `node tests/reasoning-batch-ui.mjs`: ordered burst batching and a single completed reply.
- `node tests/chat-results-ui.mjs`: parallel separate turns, quotes, typed results, desktop 1440px/mobile 360px.
- `node tests/reasoning-live.mjs`: opt-in real provider check for a later correction and silent remark.
- `node tests/reasoning-memory-live.mjs`: opt-in scoped durable memory check; removes its isolated fixture afterward.
