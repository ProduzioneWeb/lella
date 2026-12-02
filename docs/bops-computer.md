# Bops computer integration

Internal evaluation adaptation of https://github.com/OrgoAI/bops/blob/main/lib/server/computer-task.ts, retrieved 2026-11-04. Upstream copyright and FSL-1.1-ALv2 license are preserved in third_party/bops/LICENSE. Commercial distribution requires license review.

Set LELLA_COMPUTER_ENGINE=bops with LELLA_BROWSER_AGENT_PROVIDER=openai. OPENAI_COMPUTER_MODEL selects the native computer-capable model. Existing browser provider settings select local Chrome or the configured controlled browser. No Orgo rental is required for local Chrome.

The worker now supplies screenshots on each eligible decision and exposes OpenAI's native computer tool alongside Lella's existing act tool. This adapts Bops' computer/function tool dispatch and action protocol; it does not import Bops' shell, app integrations, vault or unrestricted xdotool executor. Each response executes at most one action, then takes a fresh observation. Lella retains task persistence, budgets, preview, takeover, secrets handling and completion verification.

Pixel clicks must bind uniquely to an observed control, and pass the existing approval executor. Typing, dropdown selections and consequential action details use act. Safety checks pause; action batches and unsupported pixel actions fail closed. Arbitrary canvas interactions, drag and desktop shell control are not supported. This is deliberately a browser adapter, not the full Bops desktop runtime.

Verification: node scripts/verify-bops-computer.mjs exercises a real screenshot/model click on example.com, executes through controlAction, and verifies the IANA destination. Unit tests cover safety pauses and unsupported actions. Tests do not establish that all third-party workflows succeed.

The agent now continues native computer/function calls across worker steps: the previous call receives the actual next screenshot or structured observation before another action is chosen. Only the most recent call/output is retained, with Lella's task progress supplying earlier context to bound token costs. Rejected pixel actions return an explicit non-execution reason to the next decision. Across a human pause or server restart, Lella restores the task journal and browser session and starts a new model conversation from current observations; it does not claim to transfer model-side browser state.

The real verification script now checks the second agent decision too: after navigation it feeds back the actual screen, asks for completion evidence, and checks the cited text against the destination DOM.
