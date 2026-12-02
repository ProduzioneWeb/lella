# LLM usage and efficiency

The same configured Anthropic model remains in use. Stable system instructions use an explicit five-minute ephemeral cache breakpoint; changing task/user data remains after that breakpoint. Cache eligibility and hit rate depend on Anthropic's minimum token threshold, identical prefixes and tool definitions. Writes can cost more than ordinary input, so measure actual cache reads rather than assume savings.

Browser vision is text-first between checkpoints: first observation, every fourth step, errors, sparse pages, no controls, and scroll/visual expectations still include screenshots. Existing secret-entry pauses and payment approvals remain unchanged. Set LELLA_BROWSER_VISION=always to restore prior behavior; set LELLA_PROMPT_CACHE=off to disable caching.

API responses record numeric input/output/cache-write/cache-read counts, model and task ID in .local/llm-usage/YYYY-MM-DD.jsonl (ignored by git), and the same metadata in server logs. Prompts, answers, URLs, screenshots, card details and credentials are not written by this logger. Logs are local to this server; they are not an account-wide billing report. They require normal operational retention management.

Run `node scripts/usage-report.mjs` or append a YYYY-MM-DD date to aggregate by task and model. Token totals are not dollar totals: provider pricing, web-search fees and other charges must be reconciled with the Anthropic console. No automatic model downgrade or new spending cap has been enabled in this first pass.

Reference: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
