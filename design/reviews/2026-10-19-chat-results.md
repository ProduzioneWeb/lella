# Typed result UI review

Scope: /app response layer only. Existing app colors, type, spacing and layouts retained. Marketing untouched.

| Before | After | Why |
| --- | --- | --- |
| Free-form text with inline source links | Short bubble + typed result cards | Separates answer from deliverable |
| One global busy lock | Per-request status and completion | Independent work lands immediately |
| Long answers could overflow | Internal table scrolling, wrapping reading cards | 360px viewport remains within bounds |
| Every result could carry unrelated links | Observed actionable links only | Facts stay concise |
| No copy control | 44px copy action with feedback | Templates/code are immediately usable |

Screenshot pass: 1440×1000 and 360×800, examined rendered images. Table scroll is local to its card; no document overflow. Replies completed out of order and the older request rendered a quote. Photo placeholders preserve honest provenance. Reading cards retain readable hierarchy and use existing contrast tokens.

Motion audit (animate, improve-animations, review-animations): this high-frequency reading/composer surface adds no animations, reflows, timers or typing effects. Keyboard and reduced-motion behavior remain immediate. No new motion findings.

Impeccable audit: semantic headings/tables, labeled scroll regions, native links/buttons, focus outlines, copy failure feedback, inline retry and bounded overflow. Known infrastructure limits documented in RESPONSES.md; no inert approval button or fabricated artifact links.

Final verification: 39 regression tests passed; TypeScript/lint and production build passed. Real provider returned a template card and created a CSV via create_artifact; its URL returned the supplied rows and rejected access without the session cookie. Provider returned intermittent request errors during earlier attempts; they remain attached to their request with retry, rather than disappearing or becoming fabricated answers.
