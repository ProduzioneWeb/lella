# Latest supplied reference

Primary visual: `design/imported/lella-ultima-codex/reference/ULTIMA-LANDING.png` and the user's `Lella_ La Tua Assistente AI.png` (770 × 2043). The archive contains a flattened image, section crops and starter components, not editable photographic or 3D layers. Its embedded prompt was treated as supporting project material, not as a replacement for the user's request.

Implemented: section order, compact header and email-style hero CTA, dark hero and demo bands, lavender problem section, photographic Personal/Business cards, Apple Watch concept between the cards and differentiators, four feature cards, memory panels, privacy section, two-column FAQ, compact final waitlist. Existing interactive demo expands on request. Personal/Business actions select the corresponding demo. Watch steps are local and do not request microphone access.

Intentional/current differences from the raster reference:
- Responsive HTML text and panels have different line wraps at different viewport sizes. Raster lettering and tiny synthetic details are not copied as live text.
- The two portraits are dedicated high-resolution generated photographs inspired by the reference. They replace the blurry raster crops. Facial identities and small scene details differ; the composition and lighting remain similar. The cloud is a separate overlay. Prompts: `design/portrait-prompts.txt`.
- The watch scene is a generated on-wrist photograph. The cloud and lavender background use existing optimized assets, so their exact shape and lighting differ.
- Hotel/flight cards are illustrative HTML. No third-party booking services are connected. Prices and availability are examples.
- Signup stays disabled until Supabase and privacy are verified. The hero CTA scrolls to the real form; it does not collect an email itself. The real form includes separate consent and Personal/Business selection.
- Access points lead to the upcoming-access section, not a nonexistent login. Prices are not invented; the price link opens the FAQ.
- No deployment has been performed.

Main source: `components/landing.tsx`, `components/marketing-art.tsx`, `components/watch-preview.tsx`, `components/waitlist.tsx`, `app/reference.css`.

Watch update: the stylized CSS hardware has been replaced by a generated on-wrist lifestyle photograph (`public/images/lella-watch-lifestyle.webp`). It is an illustrative concept, not a real app screenshot. The local interactive sequence remains available without microphone access. Prompt: `design/watch-lifestyle-prompt.txt`.

Latest expanded reference: added the Personal/Business task carousel and four-step workflow in the supplied order. The desktop hero fills the viewport below the header; other sections use larger typography and vertical spacing. All task cards open real dialogs and can open the working demo. The previously requested sharp portraits and human-on-wrist Watch scene are retained. Original art, reconstructed miniatures and type details still differ from the flattened reference; the result is not a literal pixel-for-pixel copy.
