# Compact browser handoff

Implemented the requested compact fallback actions using existing DESIGN.md tokens. “Rileva campi” and “Apri browser” share two equal columns at desktop and mobile sizes. Removed the empty outer panel treatment. The explanation is now “Continua nel browser. Quando hai finito, riprendo io.” Existing stored copies of the exact previous explanation are normalized only for display.

The existing action handlers, secure form and browser dialog remain connected. No new motion was introduced.

## Verification

An isolated Playwright fixture exercised the real frontend with mocked API responses at 1440×900 and 360×900. Checks passed for equal adjacent button placement, minimum 44px targets, no horizontal overflow, compact copy, keyboard order, field detection request and opening manual browser control. No page errors were observed. Screenshots were reviewed at both sizes; outputs are in `output/playwright/handoff-actions/`.

Independent design and technical reviews found no actionable defects. The technical review ran the impeccable detector on the changed targets: exit 0, no findings. Motion review confirmed no added animation. TypeScript, 364 automated tests and the isolated production build passed.

The live Safari chat displayed the shortened text. The full two-button action states were verified in the isolated fixture; this does not establish successful real INPS document retrieval. That separate live test is recorded in `f24-downloads-2026-11-20.md`.
