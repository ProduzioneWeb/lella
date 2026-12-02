# Continuous workspace and browser interaction
Reviewed 1440px desktop and 360px mobile screenshots. Header/rail seams removed; a shared contrast veil preserves the Iris Petal canvas without independent navbar/sidebar backgrounds. Cards keep the glass system. No new animation; static surfaces, native disclosure, existing reduced-motion support.

| Before | After | Why |
| --- | --- | --- |
| Header strip and vertical rail border | Transparent planes on one shared canvas | Continuous workspace |
| Dedicated scroll and typing buttons | Wheel, direct typing, paste, keyboard commands | Natural desktop takeover |
| Inputs dropped while sending | Serialized input queue | Preserve typing order |

Real Chrome fixture: click OTP input, type with keyboard, Enter, wheel down/up verified against remote scrollY, then resume same task. Desktop/mobile screenshots reviewed; no overflow or JS errors. Alternative controls remain in disclosure. Escape/Tab remain native for accessibility. 85 tests, typecheck and production build pass. Drag-and-drop and native mobile keyboard invocation are not implemented by this screenshot-based view.
