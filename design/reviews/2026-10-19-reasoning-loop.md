# Reasoning interaction review

The existing result-card visual system is unchanged. Inspected 1440px desktop and 360px mobile screenshots after the logic change. Result-table overflow stays within its own region; reply quotes and composer remain usable. Playwright verifies two burst messages create one ordered request and leave no orphaned status cards; distinct turns still complete independently.

| Before | After | Why |
| --- | --- | --- |
| Each send could start before a quick correction | A 400ms burst is read as one turn | Later instructions are available before work |
| Forced tool selection sometimes failed | Auto selection with server-enforced preparation | Compatible with configured model |
| A remark would need a visible answer | Silent close after any durable-memory write | No unnecessary conversation clutter |

No added animation; keyboard/composer responses remain immediate. Reduced-motion behavior is unchanged. No color, typography, spacing or layout change. Semantic table/focus/copy and mobile checks from the typed-results audit remain applicable. No new motion findings.
