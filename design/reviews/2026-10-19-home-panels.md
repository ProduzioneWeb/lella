# Home panels review

The current app's Operate tokens are retained; DESIGN.md extended before implementation. Scope is the local responsive client, not a new marketing visual identity.

| Before | After | Why |
| --- | --- | --- |
| Home replaced chat on desktop | Independent 360px right sidebar at 1280+ | Preserve conversation while glancing |
| Static unconnected panels | Agent request bridge and bounded response cards | Show actual returned results |
| Long internal instruction in chat | Short user-facing panel request | Keep implementation language out of the conversation |
| Refresh response repeated in thread | Background update hidden from visible thread | Avoid progress and refresh chatter |

Checked desktop1440, drawer1000 and mobile360. Native dialog supplies modal focus containment; Escape/backdrop closes drawer and returns toggle focus. Chat remains mounted. Screenshot review found no page overflow. Light/dark values inherit verified client tokens; warning text has distinct AA-oriented tokens. Skeleton opacity pulse is reduced-motion gated, result opacity fade200ms. Keyboard reorder uses Space/arrows/Escape plus explicit move buttons; native drag available on desktop, long-press selects on touch.

Limitations: scheduler runs only in a visible online browser, minimum hourly. Countdown requests use daily cadence. No server cron, plan billing enforcement or OAuth email/calendar adapters exist. Weather uses explicit geolocation consent and agent retrieval. Panels render compact textual/link/table results; generalized charts/tabs/numeric tiles and connector-specific wall classification remain future work. Expired state renderer exists but has no billing source. No changes to marketing or publication.
