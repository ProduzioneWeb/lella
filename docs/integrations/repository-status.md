# Requested repository integrations — 2026-10-22

This is a capability inventory, not a claim that every repository has been embedded or that every government procedure is supported end-to-end.

| Project | Implemented use | Remaining boundary |
|---|---|---|
| browserbase/stagehand | Pinned 3.7.3 Playwright-compatible SDK. A bounded `observe` fallback proposes navigation targets in the existing session. Existing Lella executor validates targets and owns all actions. Real model observation tested. | Not an autonomous replacement; does not guarantee every site works. |
| browser-use/browser-use | Pinned 0.13.11 Python dependency and read-only DOM observer attached to the same session. No second browser or autonomous submission agent. | Python environment must be installed on each deployment. |
| Browserbase human-in-loop template | Existing Lella pause/resume, owner-scoped sessions, secure entry and one-card-per-task lifecycle retained. | Template source was not copied; this is an existing equivalent flow, not a new template installation. |
| OpenAI computer-use guide | Reviewed in original request as an alternative provider. | Not implemented; this is documentation, not a repository. Existing Anthropic worker retained. |
| DIAG-Sapienza-BPM-Smart-Spaces/AdmPCrawler | Normalized, sourced JSON procedure export importer and searchable `municipal_procedures` adapter prepared. | No crawler code copied or run: upstream has no published license. No dataset imported. Obtain permission/licensed exports; normalize CSV fields to the schema below. |
| davidebr90/concorsi-bridge | Read-only `public_competitions` connector searches the published JSON dataset, exposes its update date and links/source information. | Dataset is secondary discovery data, not live official eligibility or application completion. Verify official notices. |
| italia/anpr | Read-only official technical-reference connector. | Documentation is not a citizen transaction API or government integration credential. |
| italia/anpr-opendata | Read-only `anpr_statistics` connector for population, residency, certificates and access aggregates. Fixed source URLs, bounded results and one-hour cache. | Aggregate statistics, not citizen records. |
| italia/spid-cie-oidc-nodejs | Configuration requirements reviewed; disabled readiness checker and onboarding checklist written. | Published SDK removed after unpatched dependency advisories. No live federation client/callback implementation. |
| pagopa/io-app | Official repository documentation available through technical-reference connector. | Native mobile app not embedded or copied into Lella. No IO citizen API access granted. |
| pagopa/io-wallet-sdk | Pinned verifier/federation/utils packages; gated v1.4 authorization-request helper and server configuration validation. | Disabled pending onboarding; callbacks, verification service and conformance work remain. |

## Browser operation

Fallback runs at most once in a worker invocation after an action error or an ordinary navigation blocker. Both libraries connect through the existing session's server-only CDP endpoint. Browser Use adds DOM context; Stagehand identifies targets. Lella's current approval and secure-form paths remain the only action executors. Populated inputs and credential/payment pages are excluded from supplemental inspection. Raw observations are not persisted by these adapters. Stagehand inference logs are disabled, its output budget is capped at 1,800 tokens, and numerical usage is recorded in the existing usage report.

Disable independently with `LELLA_STAGEHAND=off` or `LELLA_BROWSER_USE=off`. To install Browser Use on another host:

```
python3 -m venv .local/browser-use-venv
.local/browser-use-venv/bin/pip install -r integrations/browser-use/requirements.txt
```

Set `LELLA_BROWSER_USE_PYTHON` for a different interpreter location. No API keys are required for its read-only DOM observer. Stagehand uses existing `ANTHROPIC_API_KEY`, `ANTHROPIC_WORKSPACE_ID`, and `ANTHROPIC_MODEL`.

## Procedure export import

```
node scripts/import-procedures.mjs normalized-export.json
```

Input is an array of `{title, description, sourceUrl, retrievedAt, municipality?}` records. Sources must be HTTPS and carry retrieval dates. Do not import private citizen information. The index is local, ignored by Git and treated as untrusted research material. This is an export adapter, not an installed Crawl4PA crawler.

## Verification

- `node tests/browser-integrations-smoke.mjs`: both libraries attach to the same synthetic session; Stagehand disconnect preserves it; Browser Use reads controls; secret-form exclusion.
- `LELLA_TEST_STAGEHAND_MODEL=1`: opt-in real Stagehand observation using an explicitly configured test key/environment.
- `node --test tests/repository-integrations.test.mjs`: bounded datasets, provenance validation, disabled identity readiness.
- `node tests/inspect-asst-dropdown.mjs`: public ASST dropdowns, no application submitted.

Identity requirements: [identity-setup.md](identity-setup.md).
