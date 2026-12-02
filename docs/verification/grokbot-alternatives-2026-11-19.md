# Grok Bot alternatives: relevance to Lella — 19 November 2026

## Scope and conclusion

Current GitHub metadata, upstream documentation and selected implementation files were inspected. No new runtime was installed, no autonomous/browser benchmark was run, and no customer sessions or production configuration were changed. Recommendations below are candidates for testing, not claims of demonstrated improvement.

Prioritize narrowly scoped experiments: open-super-agent's persistent viewer and explicit handback; OpenMausBot's computer lifecycle and durable browser profiles; Hotline Computer's incremental screen transport. Retain Lella's own approval and secure-input boundaries. None of these reviews establishes reliable INPS/SPID, merchant checkout, Safari takeover or authenticated PDF handling.

Lella currently integrates the computer/supervisor portion of OpenBot at `b6932d31a8d6e7896c15139dfc27a6c6911deb27`, through private CDP and its own Playwright executor. It does not use OpenBot's full chat product or native handoff protocol. See `docs/openbot-integration.md`.

## Candidates

| Repository | Freshness / license checked | Relevant findings | Decision |
| --- | --- | --- | --- |
| [open-super-agent](https://github.com/kadaliao/open-super-agent) | Created Nov 4; pushed Nov 19; MIT; alpha | Own Docker computer; noVNC viewer; explicit takeover/handback; stale actions rejected after handback; budgets and teach-a-task workflows | Strong new candidate for a bounded takeover experiment, not a full migration |
| [OpenMausBot](https://github.com/milind-soni/OpenMausBot) | Created Aug 11; pushed Nov 19; Apache-2.0 | Durable workspace/browser profiles; stopped-desktop restart; image validation and ownership leases; extensive lifecycle fixtures | Strong reference for session recovery; preserve Lella's stricter permissions |
| [Hotline Computer](https://github.com/1broseidon/hotline-computer) | Created Sep 3; pushed Nov 19; MIT OR Apache-2.0 | Rootless Linux desktop; MCP; changed-region PNG WebSocket frames; file transfer; server-enforced viewer control lease | Useful transport experiment; not a full Grok Bot replacement |
| [Celesto OpenMuse](https://github.com/CelestoAI/open-muse) | Created Nov 17; pushed Nov 17; Apache-2.0 | Explicit takeover, action-bound approvals, unknown-outcome handling and popup quarantine | Useful recovery/approval design reference; disposable sessions conflict with persistent logins |
| [SuperBot](https://github.com/davidondrej/superbot) | Created/pushed Nov 15; MIT | Rust bot orchestration, file memory, routines, CLI adapters | Watch only: README explicitly says approvals and browser/GUI computer use are still planned |
| [DuskBot](https://github.com/DuskBotAI/duskbot) | Created Nov 5; pushed Nov 19; PolyForm Noncommercial | Own desktop, takeover, vault and multiple engines advertised | Not a freely reusable commercial foundation; separate commercial license required |
| [Rome](https://github.com/rome-os/rome) | Created Aug 23; pushed Nov 19; MIT | Persistent typed actions, app-private data, reusable workflows and interfaces | Relevant later to SOPs; broad runtime change, not a demonstrated scrolling or handoff repair |
| [Tobs / DeepSeekBot](https://github.com/BotHarness/DeepSeekBot) | Created Sep 16; pushed Nov 19; MIT | Bot teams, Git-backed memory, routines, computer capabilities through DeepSeek Harness | Lower fit: plugin for another harness, not a standalone browser component |
| [Companion](https://github.com/mittal-parth/companion) | Created Nov 7; pushed Nov 17; GitHub returned no detected license | EC2-per-user design, ACP, browser streaming | README explicitly says not yet usable; do not integrate |

Dates describe GitHub repository creation/push activity, not independent release quality. Upstream test documents describe their own evidence, not tests executed in this review.

## Concrete implementation findings

### open-super-agent

- [`Computer.tsx`](https://github.com/kadaliao/open-super-agent/blob/main/web/src/components/Computer.tsx) uses `@novnc/novnc`. The connection effect depends on bot identity/retry; changing interactivity updates `viewOnly` separately. This is a useful pattern to investigate for reducing reconnection during takeover. It is not measured evidence of lower latency in Lella or Safari.
- [`base.py`](https://github.com/kadaliao/open-super-agent/blob/main/osa/computer/base.py) tracks human/bot ownership with a handback event. Browser operations wait during manual control; stale-sensitive operations are rejected after that wait rather than executed against a changed page.
- [`tools.py`](https://github.com/kadaliao/open-super-agent/blob/main/osa/computer/tools.py) includes executable confirmation checks as well as model-facing approval instructions.
- [`cdp_helper.py`](https://github.com/kadaliao/open-super-agent/blob/main/osa/computer/cdp_helper.py), `INSPECT_JS`, classifies consequential labels with English and Chinese patterns plus HTML form heuristics. Italian labels are absent from that regex. This is a specific review concern, not a live demonstrated bypass of the entire app.
- Its desktop app defaults to the host Mac. Lella must use its isolated Docker-computer option, consistent with the product requirement.

### OpenMausBot

- [Local VM documentation](https://github.com/milind-soni/OpenMausBot/blob/main/apps/docs/content/docs/computers/local-vm.mdx) specifies durable mounted workspace and browser profiles. Downloads outside that workspace may be lost on recreation. Defaults are 4 GiB and 2 CPUs per desktop, so additional desktops are not costless on this Mac.
- [Resume verification](https://github.com/milind-soni/OpenMausBot/blob/main/docs/verification/local-vm-resume.md) distinguishes synthetic UI fixtures from reported real Linux Docker stop/start and abrupt-stop checks. It explicitly excludes other platforms and replacement-image persistence from that live acceptance.
- [Approval levels](https://github.com/milind-soni/OpenMausBot/blob/main/docs/approval-levels.md) documents Full access as the default for ordinary new bots/threads, with separate hosted-workspace behavior. This must not become Lella's default merely by importing the runtime.

### Hotline Computer

- [Viewer guide](https://github.com/1broseidon/hotline-computer/blob/main/guides/viewer.md): X DAMAGE finds changed rectangles, delivered as PNG patches up to 20 times/second, with full-screen updates on connection/lag. No performance claim is validated here.
- [`src/viewer.rs`](https://github.com/1broseidon/hotline-computer/blob/main/src/viewer.rs) contains ownership checks and tests for view-only input, immediate takeover and stale viewer behavior.
- A human control lease expires after ten seconds without input. For Lella, waiting on a phone to scan a QR or approve SPID must remain a human-controlled pause until explicit handback.
- [Secrets guide](https://github.com/1broseidon/hotline-computer/blob/main/guides/secrets.md) explicitly says screen/non-text output is not redacted and its keyring file is not encrypted. Its secret mechanisms are not a replacement for Lella's secure input boundary.

### Celesto OpenMuse

- [README](https://github.com/CelestoAI/open-muse/blob/main/README.md) identifies it as a local-development preview. QEMU public browsing is enabled; cloud public browsing is disabled.
- Local computers are removed on stop/server exit. Restored chat history starts a fresh computer. This cannot by itself preserve an authenticated INPS session across restart.
- Approvals bind to the exact page/action and expire; ambiguous post-dispatch failures are represented as unknown outcomes and are not blindly retried. Useful design to compare against Lella's existing behavior.
- Ordinary clicks and form changes also require approval, which would not solve the user's concern about excessive interruptions without adaptation.

## Existing foundations and misleading search results

- [Latest OpenBot README](https://github.com/CopilotKit/OpenBot/blob/main/README.md) now describes MIT application code with separately licensed CopilotKit Intelligence. Personal local experimentation uses a free license; production requires a production license. This is a reason to review the dependency boundary before upgrading, not a claim that Lella's pinned computer adapter already needs that service.
- [Rakazo](https://github.com/elie222/rakazo) has advanced since our tested Nov 16 commit. The prior standalone-driver failures remain evidence about that commit only; current head was not rerun. See `rakazo-evaluation-2026-11-16.md` for scope and real results.
- GitHub metadata identifies `delltrak/SuperAgents` as a Rakazo fork and `nathan-npc/openmausbot` as an OpenMausBot fork. `drewsephski/kith` describes itself as carrying Rakazo fork changes even though GitHub does not label it a fork. Do not treat these as independently validated new engines.

## Next test, if implementing

Use disposable local fixtures and the existing Lella baseline. Test Safari wheel/touch scroll, nested dropdowns, a long idle QR-style takeover, explicit handback, stale target rejection, two tabs, reconnect, browser profile persistence, document upload/download, and redaction of manually entered OTPs. Check Italian consequential actions without approval (`Paga ora`, `Conferma ordine`, `Elimina account`) and ensure an uncertain submission is not replayed. Measure first-frame and input-to-frame latency before claiming a speed improvement. No real login or purchase is needed for these fixtures.
