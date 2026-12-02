# Public commerce verification — 2026-11-04

Real configured model and local Chrome; no accounts, carts, purchases or payments.

- Just Eat: completed postcode 20146 → Pizzeria Tripoli menu → Margherita from €7.00. The initial test incorrectly required a trailing slash after `/menu`; this assertion is corrected. Visible Chrome is now selected automatically for Just Eat.
- Amazon: dismissed optional cookies, searched USB C cable, opened a product. Worker stopped at its token budget before final evidence verification. This is a partial result, not a completed shopping test.
- Deliveroo: fixed transient observation failure while page remained alive; dismissed cookies and reached location suggestions. Selecting the suggestion still requires approval under the existing execution guard. Menu browsing is not yet verified.

Fixes retain execution-layer approvals. Bounded observation retries do not replay navigation, submission or payment. An actually closed page still fails closed.

Regression checks: browser mode, redirect recovery, controls and final-submission approval, TypeScript.

Run `CHECK_TARGET=amazon|deliveroo|justeat node tests/commerce-live-check.mjs` (choose one value). These tests consume model credits. Reports/screenshots are in `output/verification/commerce-*`.

These results do not establish checkout, Amazon Fresh, delivery availability for a real address, authenticated orders, or support for every website.
