# Community component adaptations

References inspected on 21st.dev:
- SmoothUI Animated Tabs: https://21st.dev/@educalvolpz/components/animated-tabs
- ShadcnSpace Accordion 09: https://21st.dev/@shadcnspace/components/accordion-09
- Magic UI Interactive Hover Button: https://21st.dev/@dillionverma/components/interactive-hover-button

Implemented independent adaptations: segmented sliding selection in the capability carousel and expanded demo; single-open FAQ with highlighted answer and plus/minus indicator. Kept only the directional arrow hover feedback from the button reference, avoiding duplicate labels and oversized fill effects. No library dependencies added. Existing card fan retained. No copy, links, metadata, tracking, waitlist or product logic changed.

## Visual and accessibility critique
Desktop 1440px and mobile 360px reviewed. First review found closed FAQ rows sizing to content; corrected to full width so dividers and toggles align. Existing charcoal/lavender identity and roomy section layout retained. Native buttons, aria-pressed filter states, aria-expanded/controls and hidden answer regions retained. FAQ audit checks WCAG A/AA via axe. No autoplay or continuous motion added.

## Motion review
Segment indicator: transform, 200ms ease-out, instant keyboard selection. FAQ plus/minus: transform, 200ms; instant while keyboard-focused. Action arrow: transform, 200ms, only fine-pointer hover. All new motion disabled by prefers-reduced-motion. No height, width, color or layout animation.

## Validation
Production compilation and TypeScript lint passed. Existing 14 integration tests passed, including fail-closed waitlist. Browser checks in tests/community-components-checks.js cover desktop/mobile overflow, audience selection, keyboard FAQ activation, single-open state, reduced motion and FAQ accessibility. No deployment performed.
