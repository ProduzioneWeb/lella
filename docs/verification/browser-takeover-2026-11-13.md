# Browser takeover responsiveness — 2026-11-13

## Changes

- Replaced per-input, per-keystroke CDP queries for payment detection with one DOM evaluation per HTTPS frame. Detection still reads the current page every time; only field classification and empty/nonempty metadata leave that evaluation.
- Warm browser API requests reuse the connected session immediately. Cold requests restore only their requested live URL. Restoration remains serialized per owner to avoid duplicate connections.
- Manual screenshot refresh interval reduced from 700 ms to 120 ms after completion; inputs trigger an immediate refresh. Requests stay single-flight and give queued input priority. Background tabs stop fetching frames; errors back off to at most one retry per five seconds. Cleanup aborts the outstanding fetch.
- Kept the existing input ordering, ownership checks, payment gate, manual-control pause and same-task resume behavior.

## Measured results

Isolated OpenBot fixture, 30 input fields, real browser interactions, no model calls:

| Measurement | Before | After |
| --- | --- | --- |
| Ten separate character inputs, server path | 1,864 ms | 120 ms; repeat 51 ms |
| Single screenshot | 12–19 ms | 27–51 ms; repeat 32–34 ms |

Screenshot latency varies between runs; it was not the main measured bottleneck. These numbers are local fixture measurements, not an external website SLA.

Rendered Lella UI with a controlled local browser and real `/api/browser` handler:

- Click takeover to first visible frame: 125 ms.
- Six characters from keyboard events to remote field: 50 ms.
- Desktop 1440 × 1000 and mobile 360 × 800 passed: takeover, reload while in manual control, clicking, keyboard navigation, typing, Enter, scrolling and same-task resume.
- No test secret in conversation, no horizontal overflow, no JavaScript errors. Desktop/mobile screenshots visually reviewed in `output/playwright/browser-manual-*.png`.
- Card detection passed for visible, hidden, disabled and readonly fields, associated/nearby/ARIA labels, dynamically emptied inputs and iframe fields. Text entry remains blocked when payment entry is required.
- 276 regression tests passed; TypeScript check and isolated production build passed. Temporary production output removed afterward.

## Limits

The local/OpenBot preview remains screenshot-based, not a 60 fps video stream. Slow external sites, remote transport latency and a cold computer start can still take time. No real account, purchase or external form submission was used for this verification. UI test chat events are fixtures; browser interaction is real.
