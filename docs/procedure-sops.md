# Procedure guidance: first batch

Reviewed 2026-11-04. Scope requested: Milan/Lombardy plus Italian national services.

The chat preparation path calls `loadPlaybooks`, which now includes matching application-owned SOPs from `lib/agent/playbooks/procedure-sops.ts`. These are agent guidance, not new executors or proof that a transaction works. Existing browser observation, secure entry, session recovery and approval enforcement remain responsible for execution.

Coverage:
- CIE: national/local routing with Milan branch; booking vs issuance.
- Passport: competent Questura/consulate, branch-specific checklist, appointment vs issuance.
- Residency: ANPR/local declaration, household/occupancy information, submission vs acceptance.
- Family doctor: Lombardy FSE change vs local ASST first registration, actual availability vs directory listings, delegated preference selection, assignment evidence.
- INPS: NASpI application only, distinct from advance, communications and status queries.
- PosteID: identity/email challenge, renewal eligibility, payment vs confirmed renewal.

Each record contains official source URLs and research status. Lombardia, NASpI and PosteID page contents were read. CIE, passport and ANPR guidance remains discovery-level where official full pages/PDFs rejected direct retrieval; the agent must retrieve current instructions before applying requirements. No universal document checklist, fixed fee or deadline is inferred from inaccessible sources. No local rule is authority for other regions.

Regression tests cover runtime playbook selection, unrelated-task exclusion, limited NASpI scope, source provenance, regional applicability and outcome distinctions. These tests do not certify live applications or logged-in submissions. No real application was submitted for this change. Other INPS benefits and other procedures are not covered by this first batch.

## Catalog discovery coverage

`authority-map.ts` now supplies official discovery entry points for identity, registry, benefits, Milan municipal services, Lombardy regional services and the Italian Single Digital Gateway catalog. The chat loads matching catalogs even when there is no detailed SOP. Unknown procedures require live discovery and explicit unknown fields, not fabricated requirements.

This is NOT a complete inventory of government procedures. Catalog pagination, individual service enumeration, source freshness checks and detailed SOP review remain outstanding. The national catalog is itself not asserted exhaustive. No count of mapped individual services is inferred from category coverage.

## Enumerated INPS catalog

On 2026-11-04 the public INPS catalog reported 449 entries. Its public page uses a cumulative `limit` parameter on the `tuttiIServizi.search.json` resource. The full response returned 449 entries and 449 distinct official detail URLs. `scripts/index-inps-catalog.mjs` validates that reconciliation before writing the bundled inventory. This is a complete snapshot of that catalog's entries, not proof of every INPS subprocedure, eligibility branch, or current availability.

The existing procedure-knowledge adapter now searches the bundled inventory along with optional local imports. Detailed requirements remain explicitly unreviewed. `data/procedures/coverage.json` records remaining authority gaps and deliberately keeps overall exhaustive coverage false. No authenticated endpoints were queried and no applications were submitted.

## Runtime source discovery expansion

Added 15 entries extracted from the Interior Ministry's public services accordion and 9 selected source records for Poste, SPID, ANPR and tax-service guidance. The source inventory now has 473 records across three bundled files; this is not 473 independently implemented workflows. Individual detailed SOP coverage remains as documented above.

Task preparation now automatically retrieves up to six matching source leads for recognized government/Poste/SPID requests. This is a local read and does not add a model call. Natural-language ranking replaces the previous every-word substring requirement. Retrieved records are explicitly untrusted leads, not eligibility evidence or approval. The existing runtime still must inspect the current official page and use its browser/secure-form/approval tools.

Validation: 225 regression tests passed; TypeScript passed. Live identity verification, purchases and government submissions were not performed for this change. No claim of universal execution support is made.
