# Lella — committed visual system

## Authority and scope
The user’s locked master at `design/master-reference/master.png` remains the visual authority. This is refinement, not a replacement direction. Preserve all copy, links, prices, metadata, tracking and application logic. Keep the full-screen hero, alternating lavender/charcoal fields, purple ribbons, original cloud identity, cards and pill buttons. The dense `?reference=true` view remains a comparison fixture.

Taste-skill’s dealt directions were evaluated. None overrides the explicitly locked composition. Its dark-room lighting principle informs contrast inside the existing dark sections only. Eyebrows, gradient buttons, rounded cards and violet are intentional reference exceptions. No video is added: there is no genuine product footage. Interactive React demos are the proof.

## Subject and argument
Lella's specific material: Italian conversations; lavender cloud; approval before action; Personal/Business; Rome hotel comparisons; Tokyo flights; passport appointments; memory preferences; watch voice concept; closed prelaunch waitlist.
The cloud accompanies concrete task outputs rather than decorative generic AI graphics.
Existing sequence remains: promise → digital overload → capabilities → four steps → travel demo → passport demo → audiences → watch → differentiation → memory → control → FAQ → waitlist. Each demo is illustrative, not a connected service.

## Type
Self-hosted Manrope display and DM Sans body, existing font variables.
Display: existing hero remains. Section headings: fluid 32–48px, line-height 1.12, tracking -0.035em, balanced.
Card headings 20px/1.25. Lead 18px/1.6. Body 16px/1.6. UI labels 14px/1.5. Captions 12px/1.5. Miniature device/interface content may use smaller type as an illustrative inset. Never shrink actual mobile running copy below 16px.

## Colors
`--design-ground` #f1ebff; `--design-surface` #faf7ff; `--design-ink` #211936; `--design-muted` #5c4b76; `--design-accent` #7934ce; `--design-tint` #e4d3fa; `--design-line` #d6c3ed.
Night: `--design-night` #100c1e; `--design-night-panel` #21192f; `--design-night-ink` #f7f4ff; `--design-night-muted` #d7cee9; `--design-night-line` #594469; `--design-night-accent` #d9adff.
Focus: accent on light; light lavender on dark. Keep supplied artwork colors and existing product/service colors.

## Layout and space
Spacing tokens: 4,8,12,16,24,32,48,64,80,96px. Section pad fluid 64–96px, content gutter fluid 24–80px. Main content max 1440px. Major narrative sections remain comfortable at 74svh, minimum 620px desktop. Steps and FAQ use content-led spacing, avoiding an empty full-screen panel. Mobile uses natural height, 64px section rhythm.
Carousel: 240px desktop cards / 248px mobile cards; readable horizontal browsing with next-card preview and existing controls. Cards must not be squeezed to fit six across.
Personal/Business: desktop keeps side-by-side image/text, mobile stacks each portrait above its full-width copy to preserve reading size.

## Shape and depth
Radii: 8px UI,16px inner panels,24px feature cards,999px pills. One quiet lifted shadow: 0 16px 48px rgba(49,24,80,.10). Product mockups retain their reference overlap and perspective. No additional glow ornaments.

## Motion
`--ease-out`: cubic-bezier(.23,1,.32,1). Press 160ms; feedback 200ms; marketing reveal 500ms; stagger60ms; reveal travel16px; hover lift2px; press scale.98.
Only transform/opacity animate. One-time, already-visible section entrances use WAAPI and IntersectionObserver; never hide SSR content. No perpetual mascot bobbing, scroll hijacking or motion library. Pointer hover feedback gated to fine pointers. Keyboard focus is immediate. Reduced motion cancels active reveals, uses static positions and preserves immediate state feedback.

## Verification
Playwright at1440,768,360. Inspect rendered screenshots, dialogs, carousel, passport flow, FAQ and closed waitlist. Audit contrast and overflow; run existing tests, typecheck/lint and production build. No publication.
Additional component geometry tokens: card min-height400px, inset preview176px, mobile portrait280px, tablet heading max640px; audience heading28px desktop. These are component geometry, not additional spacing steps.
Tablet passport stage min-height740px keeps the live form above the floating confirmation. Mobile audience headings use28px to preserve the full unedited copy. Card action markers stay compact inside miniature hero mockups; 32px markers belong to capability/feature/security cards only.

## Capability fan — requested 21st.dev reference
Visual reference: https://21st.dev/community/components/s/gallery?preview=%2F%40aayush-duhan%2Fcomponents%2Fcard-fan-carousel (Aayush Duhan). Observed in the live browser: upright central portrait card, curved fan of progressively rotated side cards, circular previous/next controls and individual position dots. Reimplement geometry with existing Lella content/assets; no third-party photo assets or dependency copied.
This section now uses full available width for the fan. Center card280×420px desktop,248×420px mobile. Horizontal step220px desktop/160px mobile; each side step rotates7deg and follows a12px quadratic vertical arc; receding scale decreases. Stage height540px desktop/520px mobile. Existing radius24px, panel/ink tokens, 16/24px padding. Nav controls48px; dot hit areas24px with8px indicators. Selection transition500ms using existing ease-out, transform/opacity only. No autoplay; native buttons, keyboard arrows/Home/End, reduced-motion static changes. Side card click selects, active card opens original detail dialog. Copy, Personal/Business data, demo handoff and waitlist logic unchanged.
Fan finishing: top scrim rgba(16,12,30,.62) keeps the existing ribbon artwork below text; audience switch centered above fan. At mobile widths only the active and immediately adjacent cards are visible/focusable; dots and arrows reach all entries.

## Additional community patterns — 16 October 2026
Adapt 21st.dev's SmoothUI Animated Tabs as a two-option sliding segmented filter, ShadcnSpace Accordion 09 as a single-column highlighted FAQ, and Magic UI Interactive Hover Button as an arrow-reveal action. These are independent adaptations of observed patterns, not wholesale package imports. Preserve every existing label, destination, handler and closed waitlist state. Reuse the existing type, color, spacing and radius tokens. Segment indicator travels 100% of its own width using transform; feedback lasts 200ms with ease-out. Hover arrow travels 4px. Keyboard selection is instant; reduced motion disables transitions. FAQ uses native buttons and hidden regions, no height animation. No new dependencies or decorative perpetual motion.

## Phone scroll showcase — supplied component, 16 October 2026
User-authorized exception to the earlier no-motion-library rule: integrate Framer Motion for the supplied PhoneScrollHero in the existing travel demonstration, leaving the main hero intact. Keep existing heading, description, CTA and flight example copy. Screen content is live React, not the unrelated fashion video in the sample. Place the reusable primitive in components/ui with shadcn-compatible aliases and cn utility.
Chassis geometry: widths208/240/272px, 9:19.5 aspect ratio, frame radius40px, screen35px, bezel6px, perspective1200px. Camera black is hardware; all other colors map to existing night tokens. Stage minimum1120px mobile/1280px desktop; natural expansion for zoom. Heading-to-phone gap80px keeps controls unobscured. Motion: initial22deg X tilt and .94scale, final0deg/1scale, phone climbs12% of own height and title24px. Direct scroll progress, no easing lag. Animate transform only; passive scroll and one pending RAF using ownerDocument window, detach/cancel on cleanup and reduced motion. Freeze the current pose while a screen control has focus, avoiding pointer target movement. Reduced motion uses static natural-height content with no scroll listener.

## Sunset hero — approved replacement, 16 October 2026
The new user-supplied sunset hero supersedes the old hero composition only. Rebuild as semantic HTML: left headline, two pill actions, benefit labels; right tilted dark task workspace with six clickable previews; cloud at the lower center; four supporting cards under a curved dark edge. Keep remaining sections unchanged. Headline follows approved reference; primary CTA remains early access because registration is closed. No free-trial/live claims.
Use existing typography and lavender/night tokens. Hero desktop grid 46/54 with content max1440px; minimum viewport height, natural expansion. Headline clamp40–64px. Device radius32px, border lavender, rotation -3deg desktop, flat mobile. Desktop task cards 3 columns, mobile2; mockup sidebar hidden below768px. Scene has a generated clean sunset background; mascot uses existing original asset. Four benefit cards desktop, two tablet, one mobile. Spacing follows existing 8/12/16/24/32/48/64/80/96 scale. No new animated effect: quiet transform-only button feedback and reduced-motion support already provided. Device shadows are static. Night glass surfaces use existing night panels, text and line colors.

### Sunset reference calibration
Compare at the supplied1536×1024 viewport. Desktop landmarks: logo x96/y28; copy x96/y130; headline62px; task device left~850/top~140,width650,height580; cloud x590/y540,width255; feature band begins~780 and cards y818/h140. Hero scene uses image's native3:2 framing and significantly lighter overlays. Apply this desktop geometry proportionally above1100px; retain mobile natural flow. Task surface tokens: ink #090d1c,panel #111526,line #30324a; semantic icon colors coral #f1447b,teal #00b9ad,yellow #f0b600,purple #7942f0,orange #f47b22,blue #2979ff. Add dense browser/form miniature structure with colored task badges, light pages, sidebar and actual rows. Match thin lavender hardware rim, less rotation, and brighter lavender-white CTA. Use reference-derived closed-smile mascot.

## Signed-in app reference —18 October2026
New /app preview surface, separate from the marketing page. Mode: Operate. Desktop uses three columns:280–320px context rail, flexible chat workspace,300–340px activity rail. Mobile defaults to Home with a vertically scrolling widget feed; Chat and Progetti are separate views selected by a rounded segmented control. Match supplied dark navy canvas, restrained lavender light, white selected tab, outlined glass panels and clear14–16px body text. No phone chassis/status bar inside the real mobile app.
Scoped app tokens: canvas#090914, panel#161523, raised#232133, line#363246, text#f6f3ff, muted#bfb8cf, accent#a66bff, success#63d5a6. Radius22px panels,14px rows,999px pills. Spacing uses existing4/8/12/16/24/32px tokens. App wordmark36px; viewheading28px; widgetheading16px; body14px desktop/16px mobile; metadata12px. Main composer64px, touch targets44px. Background glow static. Only transform/opacity feedback at200ms, disabled under reduced motion.
All figures, tasks, weather and messages are explicit local demo fixtures. No external browser automation, geolocation, audio capture, auth or Supabase write. Working local interactions: view switching, project filters/search/detail dialog, task notes checkboxes/add, sample chat submission, sample quick actions. Existing marketing routes and closed waitlist remain unchanged. No publication.

## Connected browser panel
Reuse the app's browser panel, composer and suggestion button styles. Provide explicit Start, Open, Read and Stop controls with inline busy/error states. Live viewport uses the existing 16px spacing and 12px radius tokens; responsive width 100%, height 480px. No added animation. Credentials and CDP URLs never appear in the interface; the short-lived live-view link stays within the active user's local preview. Browser actions are manual; reading a page into chat requires an explicit user action.

## Agent browsing feedback
Retain all existing app tokens and layout. The live browser opens automatically when the agent uses it. Show concise status text and a bounded list of visited pages, using the existing suggestion links. No decorative motion. Disable manual navigation while the agent is inspecting pages to avoid racing operations. Empty chat starts with a brief invitation rather than a fabricated browser conversation.

## Automatic browser preview
The browser is hidden until the agent has opened a real page. Render a 360px square preview (bounded by available width) with the existing app surface, line, radius and spacing tokens. Header exposes expand and close only; remove the manual URL field/start/read controls. Expanded interaction uses a native modal dialog and Escape dismissal. No added animation; preserve reduced-motion behavior.

## Routing task status
Reuse `.aw-panel` for one updating task-status card, never append progress messages to the conversation. Emit a short launch line only when a browser session is actually created. Browser preview remains a compact read-only square; no remote typing or manual CAPTCHA instructions. No new colors or animation.

## Typed chat results — 19 October 2026
Operate mode, preserve signed-in app palette and typography. Short plain-text bubbles precede semantic result cards. Cards use existing panel/raised/line/text/muted/accent variables, 16px padding, 12px gaps, 14px inner radius. Tables scroll inside their own labeled region on mobile, never the page. Product tables put name, original photo, and price first. Copy actions and links have 44px hit targets. Thread quotes use a muted inset border. Pending work has one status card per request; independent answers appear on completion. No entrance, typing, or layout animations: frequent reading and keyboard actions remain immediate, including reduced-motion. Hidden evidence is server-only. Disabled purchasing is explicit; no pretend payment approval. Preserve all marketing surfaces.

## Reasoning-loop interaction — 19 October 2026
No visual redesign. Preserve the typed-result composition and all existing app tokens. A 400ms input burst forms one ordered turn; separate turns retain independent status cards. Superseded/remark-only turns close their existing status without adding an empty assistant bubble. No motion, new surfaces, copy changes outside this interaction, or marketing changes. Desktop/mobile result layout remains the prior verified design.

## Continuous agent client — 19 October 2026
Operate surface. Preserve Lella's DM Sans and lavender identity; remove sample account data.
Main conversation is continuous; project threads are separate; navigation and search never reset a thread.
Typography: body 16/1.6, metadata 13/1.5, card title 18/1.4, page title 28/1.2. Tabular numbers.
Tokens: dark ground #101016, panel #191920, raised #24242e, border #3e3d4c, text #f7f5fc, muted #c3bed0, accent #b997ff; light ground #f7f6fa, panel #ffffff, raised #eeeaf4, border #d4cedf, text #211b2c, muted #655b73, accent #6940ae. Primary button dark #6940ae with white text in both modes.
Spacing scale 4,8,12,16,24,32,48; card radius16, controls12, bubble24. Hit area44. Thread720, rail240, home1120 max. Desktop rail; mobile project list full-width.
Motion: optional result entrance opacity+translateY(4px),180ms ease-out; no navigation animation, reduced-motion disables it. No looping decorative motion.
Local browser persistence is explicitly disclosed; no account-sync claim. Unconfigured services show actionable explanatory states, not fabricated data or insecure credential fields.

## Home panels sidebar — 19 October 2026
Operate extension to continuous client. Reuse client color/type tokens. Sidebar width360px at >=1280, recessed ground, independent viewport scroll. At900–1279 use modal drawer with dimmed backdrop and focus containment; below900 full-screen Home, preserving mounted chat and scroll. Panel radius12px, inner16px, gap12px. Body16px, metadata13px, numeric28px tabular. Amber warning token dark#ffd48a/light#775000; warning surface uses raised neutral. Numbers carry textual arrows. Source links are actual returned sources, no fabricated favicons or timestamps. Max2 tiles and2 content blocks per panel. Refresh minimum1hour, client-active scheduler explicitly disclosed. New result opacity crossfade200ms ease-out; reduced motion static skeleton. Keyboard reorder Space/arrows/Escape, visible move controls fallback; native dialog restores focus. Empty prompt chips prefill only. Background server scheduling and OAuth templates require integrations; do not pretend connected.

### Phone composer correction
Keep one rounded composer surface; no nested textarea border, native inset shadow, resize handle or rectangular focus outline. Focus indication belongs to the rounded composer via focus-within, using existing accent token. No motion added.

## Onboarding profile
Use existing client dialog, form controls and tokens. One optional form, skippable; editable under Profile. Explicit save explains server-local storage and model use. Fields: preferred name, home city/country, timezone, language, general preferences, preferred providers. Home location is distinct from current position; no continuous tracking or identity/credential collection. One-shot location opt-in; manual city fallback on insecure LAN. No new motion.

### Sign-in-first correction
No automatic profile questionnaire on first visit. Profile remains an optional settings editor. Verified OAuth provider details should populate account identity when authentication is implemented; do not infer home location from email, locale or device timezone. Google/Apple OAuth is not yet configured in this local prototype.

## Login handoff
Observed login walls show a server-triggered Action required button within the browser card. User click opens the existing remote session, interactive only while agent navigation is paused. Credentials stay out of chat. Explicit Continue resumes and asks the agent to verify actual page state, not assume login success. Reuse existing button/dialog tokens; no new motion.

## Secure authentication bubble
Replace direct browser interaction with a separate form immediately below the read-only session. Use existing surface, line, text and primary tokens, 16px padding, 12px gaps and 44px controls. Show verified destination hostname; masked password/OTP fields with platform autofill. No animation. Secrets are transient and never enter conversation state. Disable secret entry on insecure non-loopback clients. Server binds a short-lived challenge to owner, exact page and observed authentication form; consume once.

## Approval, recovery and saved login controls
Reuse the client surfaces, typography, 16px padding, 12px spacing and existing primary action tokens. Approval is a distinct card sourced by the executor: merchant, exact action, line items/fees/total/payment when applicable. One 44px approval button, disabled while sending; no optimistic success. Changed/expired approval asks for a fresh review; uncertain submission never offers retry. Recovery shows unfinished task names with a resume control and saved login deletion controls. Secure inputs use platform autocomplete; remember-login is explicit and unchecked. No new motion.

## Durable work and compact browsing — 19 October 2026
Operate refinement; all existing app tokens remain authoritative. Scheduled activities use the existing profile dialog, labelled inputs and 44px primary/secondary controls. Background results use the same typed message cards as foreground replies, with one status row per task and explicit failure/cancel states. No invented progress percentages or ETA. Browser preview uses a 16:10 viewport capped at 190px on mobile; its header expresses running / action required / stopped / failed, never inferred transaction success. Expanded view stays read-only and secure input stays below it. No new animation; immediate state updates honor reduced motion inherently. Spacing 8/12/16/24px, radius 12/16px, body16px, metadata13px, existing light/dark tokens.

## Browser handoff — 19 October 2026
Operate mode. Preserve existing workspace typography and `--aw-*` colors/radius. Add only the control handoff: compact read-only preview, explicit “Intervieni nel browser”, modal with current site, “Controllo manuale · Lella è in pausa”, and “Ho finito, continua”. Secure forms remain below the preview. Manual controls use 44px minimum targets, 16px input text, 8/12/16px spacing and existing 12/16px radii. Remote page stays at its actual viewport inside a scrollable container; mobile supports horizontal scrolling rather than illegibly shrinking controls. No animation on screenshot refresh, typing, control transfer or resume; accurate state and immediate feedback take priority. Modal reuses native dialog focus trapping/Escape behavior. Light/dark use existing workspace tokens; no new colors or decorative motion.

## Glass workspace — 19 October 2026
User-requested app-wide glass material; preserve layout, copy, controls and all behavior. Keep existing 16px body, 13px metadata, 8/12/16/24px spacing, 12/16px card radii and 24px composer. Dark canvas #0d0c16 with static lavender (#7755b8 at 22%) and blue (#506ea4 at 12%) radial light; light canvas #f2eff9 with the same lights at 14%/10%. Dark glass rgba(31,29,46,.78), raised rgba(57,51,78,.72), border rgba(220,207,255,.20), inset highlight rgba(255,255,255,.08). Light glass rgba(255,255,255,.76), raised rgba(235,229,248,.80), border rgba(91,66,135,.22), highlight rgba(255,255,255,.85). Text remains #f7f5fc/#c3bed0 dark and #211b2c/#655b73 light. Overlay glass is denser (.94) to protect legibility. Blur 18px only on top-level header, rails, composer, cards and dialogs; nested controls use translucent fills without additional blur. Static shadows 0 8px 28px rgba(0,0,0,.10) and inset 0 1px highlight. No animated blur, gradients or shadows. Existing 180ms opacity/transform entrance only; reduced motion disables it. Reduced transparency/unsupported backdrop-filter uses opaque surfaces. Real browser page remains unfiltered. All primary actions retain primary tokens.

## Profile wallet — 19 October 2026
Operate surface under the existing profile dialog. Use existing glass tokens, 16px body, 13px metadata, 12/16px radii, 12/16/24px spacing and 44px controls. Each reference shows brand + last four digits, merchant origin and selected preference; never render a full card number. Explicit removal and default selection, inline errors, loading status and honest empty state. No new motion: payment state changes are immediate. No add-card form until a hosted PCI vault and authenticated account are connected. This wallet manages merchant-scoped references, not transferable payment credentials.

## Iris Petal background — 19 October 2026
User-supplied 21st.dev recipe becomes the app canvas: static 155deg gradient #1B1035 / #4A3A8C / #B58AC9 / #F5D6E6 at 0/33/67/100%, 0.4cqmin blur, 0.08 grain. Mount once, fixed to viewport behind the isolated workspace; pointer-events none and aria-hidden. Preserve glass surfaces and all layout/type tokens. The reading column gets rgba(16,16,22,.68) dark or rgba(247,246,250,.88) light to maintain contrast over the pink end. No background motion; reduced-transparency removes blur/grain but preserves the static gradient behind opaque controls. No external assets or dependencies. Reusable component lives in components/ui; demo is a standalone example, not an app route.

## Continuous workspace and direct browser input — 19 October 2026
Remove header/rail/sidebar plane borders and full-width opaque toolbar fills. One Iris Petal canvas and one shared contrast veil span the entire app; individual controls/cards retain existing glass tokens. No navbar strip or vertical seam. Preserve positioning, spacing, copy and navigation. Manual browser accepts wheel/trackpad, pointer clicks and keyboard typing/paste; fallback controls live in a collapsed disclosure. No decorative motion; pointer/keyboard feedback is immediate. Escape remains native to exit the dialog; Tab remains native focus navigation. Manual inputs stay out of chat/model and are serialized server-side.

## Compact running state and left Home — 20 October 2026
Running tasks use one unboxed 44px-min row, 13px muted status, a static accent dot and a 44px stop control; no duplicated user prompt. Use existing spacing/tokens; no new motion. Errors retain their actionable card. Replace redundant project rail with Home panels at left on wide screens (360px); projects remain available in top destination switch. Drawer opens from left on medium screens; mobile Home remains its own surface. Preserve saved open/closed preference; first desktop visit opens panels.

## Error replies and visible Home — 20 October 2026
Task errors use the existing assistant message layout: mascot, Lella name, 16px body and a retry control. No panel, border, small quoted prompt or duplicated request. Left Home is a 280px sidebar from 900px, 360px from 1280px; below 900px use the full-screen Home drawer. Migrate the obsolete right-sidebar closed preference once using a new left-panel key; subsequent explicit close choices persist. Existing colors, motion and spacing remain unchanged.

## Home panel creation — October 22
Use the existing accessible header plus as the single new-panel entry point. Remove the empty-state heading, explanation and preset chips. Plus opens the main Chat and presents one normal assistant question; the user's next message creates the panel through the existing agent pipeline. Preserve the user's exact message, existing panels and weather. Reuse current type, color, spacing, radius and focus tokens; no new motion or styles. Mobile closes Home and focuses the composer.

## Panel composer focus mode — October 22
The supplied glass reference supersedes the inline setup question: blur the existing conversation statically by 8px while adding a panel; keep sidebar and composer clear. Use an unboxed 14px instruction above the composer and an accessible 44px cancel control. The composer placeholder names panel creation. Sending immediately clears blur and restores ordinary chat while the sidebar skeleton loads. Escape/cancel restores the prior unsent chat draft. Existing glass/color/space tokens apply. No animation of blur or new decorative motion; reduced transparency uses muted opacity instead.

## Reference glass correction — October 22
Restore a distinct inset frosted left sidebar, keeping the floating top controls and existing navigation. Dark glass fill rgba(30,24,54,.46), raised rgba(190,165,235,.14), hairline rgba(225,202,255,.30), highlight rgba(255,240,255,.22); static 24px blur, 130% saturation. Sidebar radius24px, 12px inset, 16px gutters, soft lavender edge lighting; cards16px and composer pill retain geometry. Shared canvas veil .52 maintains readable chat while allowing Iris colors through. Light theme uses white .64 glass and dark ink. No new copy or business logic. No animated filter/shadow; preserve reduced-transparency solid fallback and existing reduced-motion behavior. Verify1440/360 and contrast over the canvas.

## Reference sidebar anatomy — October 22
Apply the supplied sidebar composition: mascot tile + lella wordmark + collapse, Home/Chat/Attività/Agenti icon rows, separated panel heading with plus, scrollable real panels, pinned Personale profile control. Projects stays in the top pill. Use existing glass tokens, 24px shell radius, 16px padding, 8px navigation gaps, 48px rows and 24px Lucide icons. Desktop sidebar extends up beside floating top controls; mobile remains a dismissible full-height drawer. Navigation must open actual chat, scheduled activities, agent information or profile; do not fabricate connected agents or panel data. No new animation.

## Optional glance panels — October 22 correction
Sidebar contains user-selected panels, not Home/Chat/Attività/Agenti navigation. Remove unsolicited weather setup and account placeholder. Plus remains the sole creation entry. Compact glass cards use 16px title with a 24px semantic weather/mail/package/calendar/general icon, concise body, and an open-chat chevron. Keep actual timestamps visible; put source/cadence/detail cards in an expandable disclosure. Never invent weather, inbox counts or shipping progress to reproduce a mockup. Existing glass/spacing/radius/motion tokens apply; no new motion.

## Weather graphic card — October 22
Replace narrative weather body with a weather instrument when the retrieved answer contains a temperature: 40px tabular temperature, 48px condition icon, 16px condition label. Sunny icon warm gold #f8d477 on dark glass; precipitation lavender. Neutral cloud when condition unknown. Do not invent high/low, feels-like, city or forecast values. Keep original response accessible in Details. For missing or uncertain data retain normal text. Reuse spacing16/12/8 and glass tokens; static illustration, no motion.

## Failed panel refresh
Keep prior data but explicitly label it “Ultima lettura · da aggiornare”. Replace large generic error prose with a compact “Aggiornamento non riuscito” row and direct retry; retain full diagnostics inside existing Details. Question walls still lead to chat. Existing tokens and static state changes only.

## Lella expression system — October 22
User character sheet is the mascot authority: lavender plush cloud with dark eyes, white top light and friendly expressions. Keep existing default avatar; use reference-derived transparent 2x2 expression artwork for thinking, working, success and error. Default 48px, task indicator32px, sidebar44px. Thinking for reasoning/questions, focused working when browser executes, concerned error for failures, happy success only on confirmed approval receipt. Expression changes are immediate. Working has a bounded three-cycle 2px translateY float; reduced-motion is static. Accessible state names when standalone; decorative avatars remain hidden beside status text. No inferred transaction success and no behavioral changes.

## Payment bubble routing
Payment card entry auto-opens only after a paused checkout exposes supported card fields. Distinct payment title, merchant hostname and explicit ephemeral-entry explanation; preserve masked inputs and existing glass form tokens. Login/OTP remains separate. Unsupported checkout offers browser handoff. No raw card persistence, no saved-card claims without provider, and final approval remains mandatory.

## Browser takeover simplification — 22 October 2026
Operate surface: retain the existing glass browser container, typography, color, spacing and radius tokens. Remove the alternative-controls accordion and separate text-entry form. The page itself accepts clicks, wheel scrolling, typing, paste, Tab/Shift+Tab and Escape; keep the existing completion action. Browser keyboard and pointer input are high-frequency and immediate, without animation. Do not alter surrounding workspace layout.

## Secure entry cards — 22 October, supplied expanded/collapsed references
This supersedes the older auto-expanded/masked-all-fields direction. Mode: Operate. A compact glass trigger below the active browser opens a native modal dialog containing the one form the actual page requests. Preserve API actions, field mapping, consent and submission semantics. No fabricated stored-card previews, OTP length, resend actions or card-saving claims.
Secure component tokens: spacing 4/8/12/16/24/32px; compact width360px, expanded440px, mobile100%; radius24px outer,16px fields,999px CTA; control44px minimum, field72px; art140px (112px mobile). Heading28px/1.2, body16px/1.5, labels14px/1.4, privacy12px/1.5. Existing DM Sans. Dark panel rgba(33,27,53,.88) with translucent lavender highlight rgba(210,185,255,.18), input rgba(222,208,255,.08), border rgba(221,199,255,.35), text#f8f4ff, muted#d0c4e3; primary#c5a5fa, primary-ink#25163d. Light variants: panel#f4edff, field#fff, ink#281b3d, muted#605072, border#b7a2d0. Shadow0 16px 48px rgba(12,7,24,.24), inset white hairline; static24px backdrop blur. Reuse happy cloud art, with decorative glass card/envelope/phone and lucide icons. No perpetual motion.
Cardholder, card number, expiry, email and OTP are readable. Password and CVV default masked with explicit accessible reveal toggles. Uncontrolled inputs keep secrets outside React state; collapse clears fields, reopening refreshes short-lived challenge. No sensitive previews when collapsed. OTP stays one native paste/autofill-friendly input, visually spaced without assuming six digits. Expiry/CVV share a row when possible. Native dialog focus containment, Escape collapse, focus returns to trigger. Dialog max-width viewport minus32px, max-height viewport minus32px, internally scrollable; backdrop rgba(16,11,36,.64) with static8px blur. The browser and chat remain visible behind the overlay. Motion pass: instantaneous keyboard/form updates; only pointer chevron transform at160ms using existing --ease-out; reduced-motion disables it. Test desktop1440 and mobile360, real secure transport against synthetic merchant fields, visibility toggles, closing/reopening, no secret leakage.

## Functional input and account controls — 23 October 2026
Operate mode. Extend the existing glass workspace; no marketing redesign or promise changes. Composer adds an attachment picker and explicit microphone start/stop beside the existing text/send controls. Attached documents appear as removable filename rows above the composer, with upload/error state and accessible full names. Voice writes editable text; it never sends automatically. Project files expose explicit “Usa in chat” and deletion. Account and connection forms use existing glass panels, native labels, inline errors and 44px targets.
Reuse scoped `--aw-text`, `--aw-muted`, `--aw-panel`, `--aw-raised`, `--aw-line`, `--aw-primary`, `--aw-on-primary`, and existing font. New control tokens: spacing 4/8/12/16/24px, radius14px, text14px desktop/16px mobile, control44px, feedback160ms. Static state changes for uploads, dictation, errors and login; any hover/press motion uses transform/opacity only and disables with prefers-reduced-motion. No decorative loading animation. Keyboard focus remains visible, mobile composer can wrap without horizontal scrolling, error messages do not disappear on a timer. Verify 1440px and360px with real controls and fixture input.

## Project workspaces — 23 October 2026
Operate mode; preserve the approved glass canvas, fonts and shared `--aw-*` colors. `/app/projects` is a project directory, `/app/projects/:id` contains that project's chats, and `/app/projects/:id/chat/:chatId` opens one conversation. Navigation has breadcrumbs, browser history and reloadable URLs. Existing single-chat projects migrate without changing thread IDs. Project metadata remains local to this browser; message persistence keeps its existing server scope.
Use a spacious directory of folder rows and a compact chat list, with a single primary create action, inline creation form, empty/loading/not-found states, and a clear back link. Do not show chat logs or a composer on directory pages. Reuse DM Sans, heading32px, section24px, body16px, secondary14px, spacing8/12/16/24/32px, radius16px, control44px. Define these as `--pw-*` tokens scoped to the workspace. Reuse glass panel, line, raised, text and muted colors; no new palette. At360px use a single column and wrap actions and long names. Navigation and keyboard actions are immediate; pointer-only press transform at160ms uses existing ease-out, with reduced-motion disabling it. No page entrance or list animation.

## Immediate new project chat — 23 October 2026
“Nuova chat” opens an empty project conversation immediately, with composer focused and no naming form. Its initial title is “Nuova chat”; the first message supplies a local, truncated title without a model call. Keep the same action visible beside the project-chat breadcrumb. Reuse the project tokens and existing 44px action; wrap the heading on mobile. No navigation animation. Existing glass styling and project creation form remain unchanged.

## Page-driven personal details and OTP — 24 October 2026
Operate mode. Extend the existing secure-entry card without changing its glass tokens, 440px dialog, typography, spacing, radius or motion. Personal forms use real visible site labels, input types and select options. Show “Dati richiesti dal sito” underneath the same browser, then a separate OTP stage after an explicit request-code action. No secret previews, chat persistence or model transmission. Preserve native labels, keyboard navigation, readable text, scrollable dialog and reduced-motion behavior. Filling fields does not authorize final application submission or consents. Immediate state updates; no new animation.

## Browser task recovery controls — 24 October 2026
Preserve the existing glass cards and all existing type, spacing, color and radius tokens. Recovery rows reuse `aw-recovery-row` and `aw-result-action`: show reported tokens separately from reserved estimates, an explicit new-budget continuation only after a budget stop, and task termination. Approval material details use existing paragraphs. No added motion, layout system, marketing copy or decorative elements. Keyboard focus and native disabled states remain; reduced-motion behavior is unchanged. Review at 1440px and 360px.

## Workspace reference replacement — 24 October 2026
Mode: Operate. Latest supplied 1536×1024 chat image supersedes older workspace geometry and canvas directions, without changing marketing. Match navy glass, compact content, violet localized light and inset sidebar. Real user panels only; never populate fake weather, payments, messages or OTP previews.
Tokens in `workspace-reference.css`: ink #f7f3ff, secondary #c4badf, base #111321, panel rgba(39,37,62,.72), raised rgba(122,103,175,.18), border rgba(185,151,244,.26), accent #bda0fb, primary #8752f6. Light theme retains a legible pale lavender alternative. Glass static blur20px, inset white hairline, offset shadow0 12px 36px rgba(8,8,20,.22). Ambient static radial light only; replace the broad pink canvas with localized violet glows. Sidebar bottom has a purely decorative curved violet silhouette.
Geometry: desktop sidebar324px with14px exterior inset, chat max1000px with32px gutters, header88px, composer68px. Spacing4/8/12/16/20/24/32px. Typography DM Sans body15px/1.6, metadata12px, titles16px, brand32px. Radius controls12px, cards16px, shell24px, composer999px. Icons20px, avatars40px, targets44px. Assistant text in content-sized glass bubbles, browser at full conversation width indented by avatar gutter, preview maximum320px high and expandable; secure trigger compact320px, matching card material, with only the actual requested form displayed. Preserve modal form fields and visibility controls.
Mobile360: sidebar remains an explicitly dismissible drawer, chat full width with12px gutters, assistant24px avatar, font15px (composer/input16px), browser no indentation, all controls44px; no horizontal page overflow. No invented timestamps or saved credential previews.
Motion: no chat entrance, sidebar or background animation. Pointer press only transform scale(.98) at160ms cubic-bezier(.23,1,.32,1); keyboard immediate; reduced-motion removes transitions/transforms. Focus2px accent with3px offset. Reduced transparency uses solid panels. Audit existing perpetual/entrance animations and suppress on this high-frequency surface.

## Sidebar correction — 24 October, user screenshot
Replace crowded header and oversized diagnostic weather card. Keep heading with plus only; move existing Home overflow menu into brand toolbar. Weather title keeps actual wording, weather artwork replaces redundant cloud heading icon. Temperature/condition first; stale label below, compact retry row, timestamp inside existing Details disclosure. Do not hide errors or imply stale weather is current. Remove the oversized bottom arc entirely. Restore purple canvas with static radial glows (rgba(135,82,246,.38), rgba(170,113,213,.28)); sidebar translucent navy rgba(26,23,45,.62), cards rgba(115,88,170,.12), quiet hairlines. Use existing spacing/type/radius tokens: brand28px, metadata12px, title15px, gaps8/12/16/20px,44px controls. No new motion; existing reduced-motion and transparency rules retained.
Sidebar review refinement: weather temperature and condition share one row, stale label remains visible below. Retry/error diagnostics move inside the existing Details disclosure with timestamp, reducing the collapsed card height while keeping recovery available. No values, labels, or request behavior change.

## Managed browser integration (2026-10-25)
Reuse the existing compact `aw-auto-browser`, header controls, result buttons and expandable dialog. Show only actual activity titles and provider screenshots; when no screenshot arrives, use a plain status message. Origin permission requests appear beneath the preview using existing card/button styles. No new color, spacing, motion or typography tokens. No simulated browser image. Expand/collapse remains immediate and honors reduced motion through the existing styles.

## Compact personal forms — 25 October 2026
Operate-mode refinement. Personal forms with six or more fields use a 640px dialog, bounded by existing viewport gutters (16px each). Preserve all site labels, ordering, validation and submission logic. Two equal columns on desktop; long address fields span both. On mobile, only short name/date/house-number/zone fields share a row; email and unknown long fields span both. Hide decorative hero artwork for these longer forms. Reuse secure color tokens, 24px shell radius, 16px field radius, 12px grid gap, 24px desktop/16px mobile padding. Title24px, labels14px, inputs16px with44px touch targets. Sticky toolbar and submit button remain reachable within the scrollable dialog. No added animation; existing transform/opacity-only motion and reduced-motion opt-out remain intact.

## Embedded Phone Harness surface — 3 November 2026
Reuse BrowserPanel and LocalBrowserView without a new visual system. Existing type scale,
night/lavender color tokens, 4/8/12/16/24/32 spacing, panel radii and responsive modal
remain authoritative. The remote phone screenshot replaces only the viewport content.
No new animation; retain existing reduced-motion behavior. Private input uses the same
manual-control path. Do not show web-specific secure forms over a phone screenshot.
Phone viewport refinement: preserve portrait aspect ratio with object-fit contain;
compact height uses --ref-preview and expanded height is capped at 70svh. Center the
screen within the existing surface, with no new colors, spacing or motion.

## Phone Harness credential entry — 3 November 2026
Extend Account collegati using its existing section, label/input and aw-result-action styles. Password-masked API key, optional reveal, Save and Remove actions; persistent status distinguishes a stored key from a connected phone. Reuse current type/color/spacing/radius tokens without new CSS. No new animation; immediate input feedback and existing reduced-motion rules. Clear key after save, never hydrate it back into the UI. On mobile retain the existing scrollable settings dialog.

## Live voice — November 2026
Extend the composer using existing workspace glass, text and border tokens. Compact call strip with headset start, mute, end, timer, clear errors and OpenAI processing notice. Spacing8/12px, radius16px, font14px, controls44px. Wrap at360px. No animation. Keep browser visible and keep existing task/approval execution unchanged. Client closes calls at five minutes; this is not a server billing guarantee.
