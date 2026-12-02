# Landing refinement — 16 October 2026

## Skills and scope
Applied taste-skill, Impeccable polish/audit/critique, Emil design engineering, animate, improve-animations audit guidance, review-animations and React best-practices. Retained the locked reference identity and all copy, destinations, prices, SEO and business logic. No new dependencies.
Impeccable's context launcher could not initialize its engine cache in the sandbox. Its written playbooks and the incumbent source/reference supplied the context; no automated Impeccable detector result is claimed.

## Evidence and critique
Taste's baseline browser inspector ran at1440/768/360. It found cramped cards, many small type sizes, no active motion, and brand-pattern warnings. Initial visual review showed narrow six-across cards, miniature mobile copy, overly empty steps, and low hierarchy between annotations and content.
Implemented wider240px desktop/248px mobile carousel cards, a shared type scale, stable card affordances, quieter solid panel interiors, natural-height steps/FAQ, mobile portraits above full-width copy, and common focus/control treatments. The hero composition, original artwork and alternating fields remain.
After the first screenshot round, fixed the passport tablet confirmation overlapping the form, a low-contrast caption, oversized actions on tiny hero cards, and mobile list marker dimensions. Confirmation round reviewed desktop hero/cards/worlds plus mobile and tablet layouts.

Taste's house-style warnings for eyebrows, violet, gradients, rounded outlined cards and shadows are intentional pinned-reference exceptions, not an instruction to replace the user's design. The two-line headline rule is also subordinate to preserving the long Business title: at360px it uses three lines at28px. Miniature illustrative interfaces retain smaller text than the marketing body. Product artwork includes layered panels by design; transparent full-card click targets are not opaque text occlusion. No footage was fabricated.

## Motion review
| Before | After | Why |
| --- | --- | --- |
| No section entrance hierarchy | One-time 500ms transform/opacity entrances with60ms stagger | Lead the eye through heading and supporting content; no hidden SSR text |
| Inconsistent button feedback | Fine-pointer hover lift and160ms press transition with cubic-bezier(.23,1,.32,1) | Immediate feedback with explicit properties |
| Motion absent or governed by scattered defaults | Shared motion tokens and cleaned-up observer/listener lifecycle | Consistent timing without a library or perpetual loops |
| New motion could continue after preference changes | Cancel active animations on reduced-motion change and keyboard input | Preserve control and keep keyboard response immediate |

Verdict for new motion: Approve. No layout/paint properties animate; no scale(0), loops, scroll hijacking, or added motion library. Reduced motion preserves content and immediate state changes. The implementation leaves existing product perspective transforms alone. Real hardware performance profiling was not performed.

## Audit
- Design system: DESIGN.md and CSS tokens now govern new styling. Historical CSS still contains hard-coded values; wholesale migration is outside this refinement.
- Responsive: no horizontal document overflow at1440,768,360; carousel intentionally scrolls horizontally with visible next-card preview and navigation.
- Accessibility: keyboard focus retained; native selects/dialogs preserved; contrast issue corrected. See final automated results below.
- Performance: a single observer, no scroll listener, no React state per animation frame; animations clean up on unmount. First-load JS remains131kB in the production build.
- Product truth: waitlist stays closed, passport remains a local simulation, privacy and launch gates untouched.

## Verification
Production build and TypeScript/lint passed. All14 existing integration tests passed. Eleven browser assertions passed: three viewport overflow/card-size pairs, carousel advance, Business dialog, passport confirmation, FAQ, disabled waitlist. Mobile axe WCAG A/AA scan returned zero violations after the contrast fix. Screenshots in output/playwright/refined-{width}-{section}.png.
Desktop axe WCAG A/AA scan also returned zero violations. Live motion check observed four staggered animations; reduced-motion state was checked after its asynchronous media-change event. Skip link is correctly offscreen at top:-100px when unfocused; its appearance in some full-element captures is a screenshot capture artifact.
