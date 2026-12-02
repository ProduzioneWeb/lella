# Muse / Hark functional target

Reviewed 11 November 2026. This is a behavioral target, not a claim of equal models, security architecture or reliability. Vendor documentation is not independent verification.

Sources:
- https://hark.com/using-hark — persistent chat, cloud Handoff, projects, memory deletion, panels, action buttons, specialties, schedules, connected services, credential vault.
- https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse — isolated computer, external permission authority, credential separation, background execution and user-controlled data.
- Prior signed-in observations: `docs/research/hark-observations.md`. Live Hark execution was unavailable due to its usage limit.

## Lella evidence and remaining scope

| Behavior | Current evidence | Remaining acceptance |
| --- | --- | --- |
| Outcome → browse → verified result | Controlled multi-page worker fixture | Real-world task quality across services |
| Private login, OTP and resume | Controlled real Chromium fixture; owner/replay guards | Live SPID/CIE/passkeys and cross-device sign-in |
| One computer/card through a task | Existing task-bound browser and reconnection tests | Provider expiry and long unattended workloads |
| Approve consequential actions | Changed-state approval rejection and uncertain-send replay prevention | Provider-specific checkout/booking acceptance |
| Memory user can inspect/forget | Chat tools added; owner isolation and durable deletion tests | Natural-language model acceptance and production privacy lifecycle |
| Known user details and file upload | Private-profile/document fixture | Live portal acceptance and full document types |
| Personal/work and projects | Independent chat state and browser tests | Multi-user organizational roles |
| Voice | Existing WebRTC integration | Human speech and spoken-task completion tests |
| Panels | Existing typed panels | Arbitrary generated mini-apps are not equivalent |
| Background and schedules | Originating-chat delivery, interruption and credential cleanup tests | Durable deployed worker; consequential scheduled work remains excluded |
| Connected services | Gmail/Calendar implementations | Production OAuth configuration and live write receipts |
| Saved payment cards | Direct merchant entry; disabled VGS collection adapter and guarded capture endpoints | Provider account/routes/domain, UI activation, retention/deletion and live verification; no cross-merchant checkout integration |
| Reusable procedures | Encrypted, chat-scoped save/list/load/delete tools; verified browser tasks can produce structural interface hints | Full workflow induction and permissioned custom tool creation are not implemented |
| Public cross-device app | Local preview only | HTTPS domain, production authentication, deployment and isolation testing |

Run `node scripts/verify-agent-experience.mjs` against the local preview. It writes `output/verification/agent-experience.json`, labels synthetic coverage explicitly, and exits nonzero if any case fails. No model credits, real credentials or purchases are used. Run `npm test` for unit regressions.

## Change in this pass

Added list_memories and forget_memory to the existing agent tool loop. Deletion is owner-scoped and atomic; it requires a current explicit deletion request and cannot run in background/delegated work. Missing IDs are reported as not deleted. The response distinguishes durable memory deletion from chat history or private profile deletion. The memory context is pruned after deletion in the current turn. This is not full account-data erasure.

## 11 November implementation

- Added `saved_workflow` to the existing chat loop. Explicitly requested instructions are saved verbatim in encrypted owner-scoped storage, separately per chat. Users can list, load and delete them from chat. A repeat loads instructions for the normal execution tools; it does not replay recorded clicks, transfer a browser session, or reuse approvals. Hosted research routing defers workflow requests to these chat tools.
- Example: “Salva una procedura chiamata Confronto treni: confronta gli orari ufficiali dei treni e non acquistare biglietti.” Later: “Carica Confronto treni” or “Elimina la procedura Confronto treni.” Saving requires explicit instructions in the current user message; automatic learning from a completed task is not claimed.
- Scheduled research now keeps its originating thread instead of always delivering to personal `main`. Legacy routines without a thread retain the original destination. Invalid thread identifiers are rejected before queuing.
- Worker exceptions mark attempts interrupted without automatic replay; cancelled jobs remain cancelled. Temporary worker authentication is revoked in `finally`, including failures.
- Validation: 241 tests passed, including a chat-route save/load fixture, encrypted persistence, owner/thread isolation, schedule routing, cancellation and credential cleanup. Typecheck and production build passed. All five controlled browser smoke suites passed on the restarted preview: navigation/auth/approval/resume, form controls, private profile/documents, personal/work continuity and composer stability. Model choices in these tests are fixtures, not proof of natural-language reliability.

External configuration checked (presence only): model keys are configured; `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are missing. `LELLA_PUBLIC_ORIGIN` is unset and production authentication is disabled. Google connections need an OAuth client and its exact `/api/connections/callback` redirect URI. Public operation also needs a chosen HTTPS domain, production authentication/storage configuration, deployment and a continuously running worker. No credentials were printed or changed.

Still not delivered: an activated payment vault, autonomous tool/specialty creation, arbitrary generated mini-apps, and verified live completion across third-party services. Existing direct merchant entry and execution-layer approval checks remain in place.

## Follow-up: vault preparation and bounded browser learning

- The user has no payment-vault provider yet. Added the optional VGS hosted-field adapter, authenticated consent-bound capture endpoint and authenticated provider callback. Capture intents expire, are single-use and owner-bound; only opaque aliases are stored encrypted. Card number, holder and expiry are hosted fields; CVC is not collected. No charge/reveal endpoint exists, and nothing was enabled in the existing payment UI. [Setup instructions](payment-vault-setup.md) describe the provider route, secrets, public HTTPS origin, sandbox checks and launch limitations. No VGS account or paid service was created.
- The controlled browser worker records only four structural techniques: native select, popup options, visible navigation links and scroll/inspect. It promotes them only after the existing result verification gate, with a completed non-cancelled task and no unresolved action. These hints are scoped to owner, chat and exact HTTPS origin and expire after 90 days. They do not store field values, labels, selectors, page text, URL paths/queries, screenshots or old approvals. They are advisory and do not execute actions independently or guarantee that the technique is still applicable.
- The existing memory permission gates collection and retrieval. `browser_lessons` in chat supports list/pause/resume/forget. Example: “List browser lessons”; “Forget browser lessons”; “Resume browser learning”. Forget clears the current chat's learned hints and pauses promotion until explicitly resumed; it is not deletion of chat/task history. No additional model call is made to learn these hints.
- Worker tests exercise promotion, subsequent-task hint delivery and disabled-memory behavior. Vault tests use synthetic aliases and a mock provider callback; they do not prove live VGS collection or merchant acceptance.
- Follow-up validation: all 251 regression tests passed; TypeScript and production build passed. The controlled Chromium smoke test passed navigation/result verification, login → OTP → same-session resume, approval invalidation, uncertain-submit replay protection and reconnection/owner isolation. The preview was restarted from `.next-vault-learning`; `/app` returned HTTP 200. No model credits, real card details or real purchases were used in these checks.
