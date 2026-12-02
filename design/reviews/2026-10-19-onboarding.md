# Onboarding review
Existing client tokens and native dialog. Optional profile fields, explicit consent, skip, edit and clear. Browser permission is distinct from saved home city; no continuous GPS or identity/credential collection. Current LAN preview requires manual city because geolocation needs a secure origin. Server-local owner-scoped profile is sent as data to the model, never as approval or instructions.

| Before | After | Why |
| --- | --- | --- |
| No reusable profile | Saved editable defaults before model preparation | Avoid asking for known context |
| Global geolocation denial | Same-origin permission policy | Allow explicit browser location consent on secure origins |
| Desktop dialog aligned left | Centered dialog | Correct desktop presentation |

Viewed screenshots at1440/360; form scrolls within dialog, no page overflow. No new motion; reduced-motion unchanged. Consent/save/edit/clear integration test passed; build/typecheck and51 regressions passed. Account sync and GPS onboarding on HTTP remain unavailable.
