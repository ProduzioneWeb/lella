# Hark behavior investigation

Observed 2026-10-24. Scope: public documentation and owner-authorized Safari UI inspection. No credentials entered, accounts altered, or payments made. Account identifiers and chat contents intentionally omitted.

## Directly observed

- Chat at `/chat` offers Home panels, Projects, search, and Settings.
- The account is at its monthly usage limit; a new agent/browser run cannot be verified in this session.
- Settings separates Accounts, Wallet, Scheduled tasks, System Preferences, and Security.
- Wallet uses `/settings/connected-cards`; the inspected wallet had no saved cards.
- `/settings/connected-cards/add` presents a dedicated form with Full name, Card number, Expiration MM/YY, CVV, and Zip code, plus Add Card. Nothing was entered or submitted. Field presence does not establish what is persisted, particularly CVV.
- Accounts at `/settings/connected-accounts` shows provider connections alongside website-specific login entries. Website entries have Details actions and distinct states including not signed in, account not found, and password rejected. This demonstrates credential availability and successful authentication are separate UI states.

## Public vendor descriptions, not independently verified

- https://hark.com/articles/introducing-hark-handoff describes a dedicated virtual computer for tasks.
- https://hark.com/security and https://hark.com/using-hark describe private credential handling and browser handoff.
- These claims do not reveal the private backend, encryption implementation, model, or exact browser automation framework.

## REA tooling status

Located original upstream https://github.com/morluto/rea through the supplied GitHub topic. Inspected official npm package `rea-agents@6.7.0` CLI help. `analyze-web-bundle` requires a CDP target; Safari inspection here uses the authorized UI tool, not CDP. Public homepage HTML is in `output/hark-analysis/public-home.html`. Attempt to fetch its declared scripts returned HTTP 403; no bundle-analysis result has been obtained. Do not present tooling installation as reverse engineering completion.

## Implications for Lella

1. Model task state, browser session state, credential availability, and destination authentication result independently.
2. Generate a private form from current destination fields; invalidate it when page/session/field semantics change.
3. After private filling, verify the destination accepted the values and transitioned. A submitted bubble is not task success.
4. Preserve one browser card per task through navigation, authentication, and OTP steps.
5. Keep field values out of model context, chat transcripts, debug logs, and screenshots used for model observation. Reusable storage needs an actual vault design; a masked input is not a vault.
6. Test dropdown changes, normal alerts, authentication transitions, OTP, validation errors, and reconnect/resume with reproducible fixtures before claiming general capability.

These are implementation/evaluation requirements derived from visible behavior and Lella's reported failures, not copied Hark internals. Live inline secure bubble, OTP, and session continuity remain unverified because the account cannot start a new task at its present limit.
