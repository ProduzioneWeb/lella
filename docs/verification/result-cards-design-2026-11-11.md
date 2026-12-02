# Content-specific result cards — design verification

Date: 11 November 2026. Disposition: **ship**, within the existing local-preview and executor limits.

This is an ordinary extension of the incumbent Lella system. Hark informs content hierarchy and disclosure; Lella retains its charcoal surfaces, lavender accent, typography, navigation and execution controls. `DESIGN.md` remains the visual authority. This verification note does not replace it, regenerate a sidecar or establish a new visual identity.

## Implemented component families

| Family | Built presentation and behavior |
| --- | --- |
| Discovery | Responsive resource tiles with title, description and a separate source-hostname link. Verified imagery uses a 16:9 frame; absent or failed imagery uses a compact 44px document icon. |
| Products | Name and price lead each comparison tile; labelled comparison facts and the source action follow. Missing imagery uses the same compact fallback with a shopping icon. |
| Facts | Semantic two-column definition list, prominent values, secondary detail, optional native disclosure and a source link. Long content wraps. |
| Schedule | Vertical dated options with location, optional price and source. “Scegli” sends the selected option into chat as a preference; it does not book or pay. |
| Order summary | Merchant, line items, fees, total and payment facts, with explicit separation from authorization. |
| Trusted approval/receipt | Existing executor-backed approval controls, optional order metadata and status. Only confirmed executor state receives the success treatment and optional confirmation link. |
| Existing deliverables and reading | Registered file/page links, tables, images, summaries, copyable templates and code retain their existing renderer paths. |

## Tokens and responsive behavior

The extension uses the existing `--aw-*` semantic colors and `--lc-*` scale from `app/app/workspace-calm.css`. Dark surfaces are ground `#0B0B0F`, panel `#14141B` and raised `#1E1F25`; lavender is `#A78BFA`. Light mode inherits the established neutral palette and `#6745AF` accent; receipt success uses the documented light green `#28664A`.

Result containers retain 16px padding and radius, flat tonal layering, a 1px border and no shadow. Tile and control radii use the existing 10px token. Category labels are 13px, result titles 16px semibold, content 14px and provenance 12px. Product prices use 20px; fact values use 28px on larger screens. Gaps follow the existing 4/8/12/16px scale. Source links and action controls retain the 44px minimum target and shared visible keyboard outline.

Discovery and product collections auto-fit 180px minimum tiles within the 800px conversation container, yielding up to three columns. At 640px and below they become one column, and schedule actions occupy their own full-width row. Facts retain two columns; at this breakpoint inner padding becomes 12px and values use the existing 20px token. Outer result padding stays 16px. Overflow wrapping and shrinking flex children keep long text within the card.

No motion was added. Native disclosure and immediate state changes supply the interaction feedback. Hover color changes are instantaneous. Existing controls disable transitions, and the inherited reduced-motion rule disables animation, transitions and smooth scrolling for the application.

## Evidence and execution boundaries

The response schema and tests require observed source URLs and retrieved sources for the new rich result families. Discovery photos must belong to the linked source page. Source admission and structural validation do not independently prove that every textual claim is correct or every comparison exhaustive.

Model result cards cannot establish confirmed status, receipt references or authorization IDs. `BrowserApprovalCard` keeps approval/cancellation calls in the existing browser endpoint flow. Its confirmation link accepts only HTTP(S) URLs without embedded credentials and appears only for confirmed state. Submitted, expired, cancelled and uncertain states retain distinct copy; they do not acquire confirmed styling. Registered artifacts remain the prerequisite for deliverable links. No QR code, ticket-generation capability or new payment executor is introduced.

## Verification evidence

Directly inspected: `DESIGN.md`, `PRODUCT.md`, `RESPONSES.md`, both result/approval components, `result-cards.css`, inherited calm tokens/focus/reduced-motion rules, response validation and rich-result test source. The Impeccable document reference informed extraction; incumbent system files were preserved.

Visually inspected in `output/result-review/`: desktop discovery and product cards, mobile facts and schedule cards, pending approval and confirmed receipt. These images show synthetic fixtures, including `example.com` links and `TEST-1234`; they are not live research or a real transaction.

The verification run reports 260 passing regression tests, passing lint/typecheck and production build, plus passing UI fixture checks at 1440/768/360px. The final browser run also passed axe checks in dark and light themes for both pending and confirmed approval states, with no runtime errors or accessibility violations reported. Keyboard activation using Enter invoked the controlled approval endpoint exactly once. The light-theme receipt screenshot was visually inspected. These are browser automation checks, not a physical-device or assistive-technology certification.

## Existing drift and practical limits

The incumbent `DESIGN.md` uses its established prose structure rather than the document reference's newer canonical frontmatter/section schema. The application base uses 14px/1.6 text while the general design prose specifies 16px/1.65 body text; conversation result content is explicitly specified at 14px. These pre-existing differences were recorded, not repaired. The implemented mobile fact-value reduction and inner padding are documented above as the responsive behavior of this extension.

No real purchase, booking, paid-model request, physical-device keyboard or screen-reader journey was tested by this pass. Ship disposition covers this scoped visual extension and controlled verification, not production readiness of all external services.
