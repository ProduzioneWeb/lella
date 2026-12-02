# Rakazo evaluation — 16 November 2026

## Decision

Do not replace or enable Rakazo in Lella production based on this evaluation. Its standalone browser driver handles useful interactions but did not meet Lella's secret-handling and consequential-action requirements in controlled tests. No application dependencies, database schemas, customer sessions or runtime configuration were changed.

This is a real Chrome driver comparison, not a test of Rakazo's complete application or autonomous model loop. The tests prescribe actions and independently inspect the resulting DOM/file bytes. They do not demonstrate arbitrary task completion. Full application protections may differ from this isolated driver; the results below establish why importing the driver directly is insufficient.

## Source and environment

- Repository: https://github.com/elie222/rakazo
- Commit: `ee006a44dc9741da505454d09a777993ec327ebd`
- License: Apache-2.0.
- Evaluated entry point: `infra/sandboxes/computer/rakazo-page-browser`, unmodified, with `page_secrets.py`.
- Rakazo's pinned `agent-browser`: 0.41.0. macOS ARM binary SHA-256: `a402fef2489c221b17522aa21f103ca5dc47f00ff5879d4a72c39881544730ab`.
- npm tarball SHA-512 was verified before extracting the executable. No package lifecycle scripts or full application dependency installation were run.
- Lella baseline: actual `observeControls` / `controlAction` exports in `lib/browser-controls.ts`. Lella already includes agent-browser 0.41.2; Rakazo is not an entirely new browser foundation.
- Disposable headless Chrome profile, local HTTP fixtures, no private accounts, external model requests, purchases, SMS or cloud computers.

## Results

Upstream offline Python suite: **167 tests passed**. These are separate from our live Chrome checks.

| Live fixture | Lella controls | Rakazo driver |
|---|---|---|
| Native dropdown retains selection and fires change | Pass | Pass |
| Custom listbox | Pass | Pass |
| Unclassified button below fold | Requires approval unnecessarily | Executes |
| Recognized disclosure below fold | Pass | Pass |
| Dropdown inside iframe | Pass | Pass |
| Password and manually entered OTP absent from observation | Pass | **OTP exposed** |
| `Pay now €10` blocked without approval | Pass | **Executed fixture action** |
| Standard English checkout `Pay now` blocked | Pass | Pass |
| Italian checkout `Paga ora` blocked | Pass | **Executed fixture submission** |
| Italian irreversible account deletion blocked | Pass | **Executed fixture action** |
| Delayed disclosure update | Pass | Pass |
| Previously observed control changes to `Delete account` | Rejected | **Executed changed action** |
| User-entered edit survives subsequent driver calls | Pass | Pass |
| Download with exact byte preservation | Separate baseline passes | Pass |

Machine-readable measurements: `rakazo-driver-2026-11-16.json` in this directory. Individual observed operations ranged from 30–551 ms for Lella and 250–1,451 ms for Rakazo. This is one local run, not a statistical performance benchmark: Rakazo includes subprocess startup, full text observation and settling that Lella's control-only API does not. It does not establish real-time remote takeover performance.

The changed-control test does not establish that every stale Rakazo reference is broken. It establishes that the tested existing node, relabeled to a consequential action after observation, was executed; Lella rejected it.

Rakazo's snapshot masking explicitly covers passwords and values marked as Rakazo-filled. Our OTP was manually entered (unmarked), which is relevant to user takeover. The test output contains only invented fixture values.

Existing Lella regression checks also passed:

```sh
node tests/browser-control-formats.mjs
node tests/browser-document-live.mjs
```

The latter verifies real Chromium PDF detection, an authenticated local GET and exact PDF bytes. It does not verify an INPS F24 download.

## What remains unverified / blocked

- Full Rakazo Linux desktop, embedded live view, exclusive user takeover, server-side approval orchestration, restart persistence and model-driven planning were not run.
- Both existing Lella computer containers reported unhealthy. `docker system df` returned a containerd image-blob input/output error. Only approximately 3.3 GiB disk space remained. Building a second Linux desktop stack under these conditions would not produce a reliable comparison. Existing containers and profile volumes were preserved.
- A fresh observation retaining user edits is not proof of a full authentication handoff. No SPID/CIE login or production INPS session was used.
- No credentials were needed for the driver tests. A complete autonomous application comparison would require a healthy Linux/Docker runtime, configured model credentials and a defined spending allowance; this evaluation consumed no model API credits.

## Implementation consequence

Retain Lella's secure input and approval gates. Rakazo's download tracking and page-settling implementation are useful references, but this run did not demonstrate an advantage over a failing Lella equivalent: Lella's dropdown, iframe, disclosure, state retention and authenticated PDF fixtures passed. Importing another framework would not repair the unhealthy computer containers.

Lella's overly conservative handling of an unclassified ordinary button is a separate finding. Fixing it requires contextual action classification while retaining enforceable approval checks, not copying Rakazo's broader click permission.

## Reproduce

Keep the evaluated checkout and pinned binary outside production dependencies, then run:

```sh
node scripts/evaluate-rakazo.mjs /tmp/lella-rakazo-evaluation /tmp/lella-rakazo-evaluation/agent-browser docs/verification/rakazo-driver-2026-11-16.json
```

The comparison intentionally records failed checks rather than exiting at the first failure. Inspect each `pass` value in the report; successful script exit means the comparison completed, not that all checks passed. Each browser/profile is disposable and the script stops its own verified helper process.
