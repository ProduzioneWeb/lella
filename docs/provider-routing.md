# Model routing and fallback

Server-only keys: ANTHROPIC_API_KEY and OPENAI_API_KEY in .env.local. Never NEXT_PUBLIC variables. OPENAI_CHAT_MODEL overrides OPENAI_BROWSER_MODEL for chat. When unset, chat defaults to `gpt-6.2-sol` and the fast path to `gpt-6-luna` (`OPENAI_FAST_MODEL`).

LELLA_CHAT_PROVIDER=auto (default) uses Anthropic for chat and switches to OpenAI on explicit insufficient-credit, 429, 5xx, or first-token timeout. LELLA_CHAT_PROVIDER=openai makes OpenAI primary and falls back to Anthropic on the same errors (`credit_balance_exhausted`, `insufficient_quota`, 429, 5xx, timeout before the first token). LELLA_CHAT_PROVIDER=anthropic keeps Anthropic primary. LELLA_PROVIDER_FALLBACK=off disables switching.

A failed primary call cools that provider down for one minute (temporary) or three minutes (credit or authentication). While the cooldown is active, later requests skip the failed provider so the user does not pay the failed-call latency every turn. Cooldown is process-local. After it expires, the configured primary is tried again, so a later credit top-up starts being used without a redeploy. The fallback is silent in the user-facing stream.

The fallback replaces only a failed model generation. It never restarts or replays a tool execution. User cancellation, ambiguous network failures, and malformed responses do not automatically switch. Model ids are remapped on the fallback (fast OpenAI models to Haiku, otherwise Sonnet, and the reverse).

OpenAI uses the Responses API with `store:false`, function tools (including `fetch_page`, reminders and deliveries), optional hosted `web_search`, parallel function calls, SSE streaming when the caller supplies `onEvent`, and a first-token timeout (`LELLA_OPENAI_TTFT_MS`, default 10s). Returned URLs are added to the grounding ledger. Image/PDF blocks are converted; unsupported blocks fail explicitly. `effort` is forwarded as `reasoning.effort` and retried plain if the model rejects it.

This is task-role routing, not an untested claim that a classifier can choose the cheapest or best model for every request. Browsing uses the configured browser provider (`LELLA_BROWSER_AGENT_PROVIDER`). Usage is logged under the actual model. No new payment/password data is added to prompts by this feature.
