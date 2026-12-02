# Model routing and fallback

Server-only keys: ANTHROPIC_API_KEY and OPENAI_API_KEY in .env.local. Never NEXT_PUBLIC variables. Existing OpenAI browser key is reused. OPENAI_CHAT_MODEL overrides OPENAI_BROWSER_MODEL for chat.

LELLA_CHAT_PROVIDER=auto (default) uses Anthropic for chat and switches to OpenAI on explicit insufficient-credit, 429, or 5xx responses. Credit failures cool down Anthropic for five minutes; temporary failures for 30 seconds. This state is process-local. LELLA_CHAT_PROVIDER=openai selects OpenAI for chat directly. LELLA_PROVIDER_FALLBACK=off disables failure switching. Existing browser provider configuration continues to select the browser model.

The fallback replaces only a failed model generation. It never restarts or replays a tool execution. Cancellation, ambiguous network failures, malformed responses, and authentication/configuration errors do not automatically switch. No automatic cycle back from OpenAI failure, to prevent runaway retries.

OpenAI uses Responses with store:false, function tools, no parallel function actions, and preserved tool call/result IDs. Search/page inspection uses OpenAI hosted web_search rather than the Anthropic-specific web_fetch schema. Returned URLs are added to the grounding ledger. Image/PDF blocks are converted; unsupported blocks fail explicitly.

This is task-role routing, not an untested claim that a classifier can choose the cheapest or best model for every request. Chat defaults to Anthropic; browsing uses the configured browser provider. Both models must support the tools/modalities used. Usage is logged under the actual model. No new payment/password data is added to prompts by this feature.
