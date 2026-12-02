# Sunset hero rebuild

Approved reference preserved at design/sunset-hero/reference.png. Rebuilt the hero as responsive React, using a generated clean landscape plate derived from the supplied reference. Optimized WebP254KB, original retained in generated_images. Full-resolution plate used deliberately because a full-height cover crop needs more pixels than viewport-width image selection provides.

New content lives in components/sunset-hero.tsx; geometry and styling in app/sunset-hero.css. Six task cards open native detail dialogs; their demo actions route to the passport section or the existing Personal/Business demo. Composer opens the demo, feature cards link to corresponding sections, primary action targets the closed waitlist. No fake live status or free-trial action. Remaining landing sections preserved.

## Design and motion review
| Before | After | Reason |
| --- | --- | --- |
| Reference as raster artwork | Real text, links, buttons and cards | Responsive, selectable and keyboard operable |
| Small responsive cover source | Full-resolution254KB background | Avoid blurry height-based image enlargement |
| Mobile cloud overlapped labels | Cloud in normal document flow | Preserve readable copy and touch targets |
| Decorative form lines | Mini form labels and report entries | Match concrete product activity |

Static device perspective on desktop, flat on mobile. No new continuous motion; hover transform uses existing feedback duration and respects reduced motion. Reference lavender, dark surface, serif-free type and warm sunset retained. Hero starts at top below overlaid navigation. Desktop screenshot1440px and mobile360px inspected. First browser run passed no-overflow, native dialog, demo opening, waitlist destination and scoped axe WCAG A/AA checks. Dev screenshot caret-style hydration warning was tooling-related; production verification follows.

Final production verification passed: build and TypeScript lint,14 integration tests,1440/360 overflow checks, native task dialog, demo composer, waitlist CTA destination and zero scoped axe violations/page errors. Final screenshots reviewed. Preview server remains on port3000; nothing published.

## Reference correction pass
Measured against1536×1024 source, not just a generic desktop width. Moved heading to y~158 and feature cards to y~818; set native3:2 background framing and removed excessive dark overlay. Repositioned device to right42% with depth perspective instead of broad diagonal rotation. Reduced miniature screen height to84px to approach source device height. Introduced source-matched semantic task colors and browser sidebar/table detail. Replaced the open-mouth cloud with a reference-derived closed-smile cloud; transparent WebP retained locally. Miniature copy remains HTML. Nav destinations and early-access behavior retained. Screenshots now await image decoding after each viewport change to prevent low-resolution captures. Static styling only; existing fine-pointer/reduced-motion feedback preserved.
