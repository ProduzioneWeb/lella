# Locked Lella master

`master.png` is the unmodified screenshot supplied by the user on 14 October 2026. SHA-256: `0712d7c122b3a8252de08ca738bb9df75557346ad37a3ad3f2a0085ac633bfc8`.

This image supersedes prior visual directions. Do not redesign the layout, palette, components or section order. Optional changes must follow, not replace, reference matching.

## Implementation

- React owns all navigation, copy, buttons, capability cards, browser panels, dialogs, FAQ, watch interaction and waitlist.
- `app/master-reference.css` scales measured coordinates from the 770px master. It replaces the three previous marketing style imports. `app/marketing-interactions.css` retains native dialog/form behavior.
- `?reference=true` removes only the requested full-screen desktop hero sizing adjustment for proportional reference comparisons. At 770px, both modes use the master composition. Below 601px the same components reflow for readability.
- No screenshot of an entire section is used as page UI.
- The old implementation is preserved in `design/archive/pre-master`.

## Assets

`public/images/master/` holds optimized WebP assets: mascot, ribbons, empty watch hardware, shoes, headphones, Rome. These are reconstructions made using built-in image_gen; they are not the original source layers and are not pixel-identical. Exact prompts are in `asset-prompts.md`. Existing sharp personal/business portraits were retained. Original hotel photographs are isolated with CSS background positioning; the closing terrain uses the existing reference's bottom artwork strip.

## Verification

Three comparison passes at 770px corrected section spacing, font line boxes, card clipping and panel overlaps. The first six section starts are checked against 0, 353, 553, 808, 962 and 1160px, with 3px tolerance. Final captures and an overlay comparison are under `output/playwright/`.

`tests/master-reference-checks.js` verifies reference geometry, the normal desktop full-screen hero, five responsive widths, capability dialogs, Business demo handoff, carousel navigation, watch steps, FAQ and disabled waitlist. This does not imply pixel-identical artwork.

Remaining intentional differences: reconstructed artwork, sharper replacement portraits, readable mobile reflow, and truthful pre-launch/privacy/waitlist status. The closing section is taller to retain disabled-form and privacy information. Optional messaging changes and carousel redesign have not been introduced.

No deployment. Supabase is still unconfigured. Waitlist remains disabled and the API fails closed.

## Comfortable section sizing (latest user request)

`app/comfortable-sections.css` enlarges all sections below the hero in normal browsing: most desktop sections use a responsive 620–940px minimum height (82svh), with larger copy, controls, cards, and previews. FAQ uses a 560px minimum. Tablet layouts stack where needed; mobile sections use content-driven heights and 65px vertical padding. Hero styles and artwork are unchanged. `?reference=true` deliberately retains the measured master calibration for comparison.
