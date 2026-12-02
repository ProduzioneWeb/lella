# OpenHuman integration status — 2 November 2026

## Implemented, not activated

`LELLA_BROWSER_AGENT_PROVIDER=openhuman` selects the new adapter for **new** browser tasks. Saved tasks retain their provider. The existing chat → browser worker path calls the adapter; it returns the same proposed-action envelope as the OpenAI/Anthropic providers. Lella's executor still owns browser sessions, preview events, secure forms, approvals and result verification. No UI or database migration.

This is a bounded **browser-decision integration**, not a replacement of Lella's full orchestration with OpenHuman. OpenHuman has no executable browser/shell tools in this bridge. It receives the worker's observations and proposes one structured action. Lella validates and executes it. This deliberately avoids exposing an unrestricted alternate executor around the approval boundary. It does not yet adopt OpenHuman's own browser, memory, MCP or multi-turn task loop.

The Rust bridge uses `openhuman-embed` at revision `3a15d059ac9aafc633e5af4a831457c8bd51f3a6`, its Runtime/Agent API, HostOnly tool scope, screenshot attachments and structured output. Each decision gets an ephemeral process/workspace; existing Lella task context is sent explicitly instead of sharing OpenHuman state across customers.

The Node bridge supplies a temporary authenticated loopback model gateway. It retains the actual OpenAI key, pins the model, disables provider storage/streaming, removes tool execution from provider requests, limits output to 1,800 tokens and admits at most one inference call. Timeout/abort kills the subprocess; failures never trigger provider replay. Unknown dispatched usage is conservatively charged against Lella's existing budget. This is not a dollar guarantee.

## Exact activation blocker

The real Rust runtime has **not** successfully built or run. The current revision's core references missing vendored types including `tinychannels_bus::ContentPart`, `tinychannels_bus::module_progressive::ChannelOutputEvent`, and `tinyagents_harness::summarization::ToolRendering`. Its minimal graph also requires `secret-file`, now explicitly enabled.

A second attempt against tagged v0.64.15 (`0de45077b0b18f1a5a3594ee2a90588cbf920950`) also failed inside upstream core with incompatible dependency types, including TinyTools results. That older facade also differs from the current documented API. The adapter remains pinned to the API it targets; it is **not enabled in .env.local**. Resolve and verify a coherent upstream dependency revision before activating. No credentials will resolve these compilation errors.

## Build and verify

With Rust installed:

```sh
cargo build --locked --manifest-path services/openhuman/Cargo.toml
node scripts/verify-openhuman.mjs
```

The verification script uses the real compiled executable with an offline model fixture. It must pass before activation. It has not passed yet because no executable could be built. It is not a live browser acceptance test.

After successful verification configure an absolute `LELLA_OPENHUMAN_BINARY`, `LELLA_OPENHUMAN_MODEL` (a model that supports OpenAI chat completions, images and JSON-schema output), and server-side `OPENAI_API_KEY`. Use `node --env-file=.env.local scripts/check-openhuman.mjs` for a non-secret configuration check. Only then set `LELLA_BROWSER_AGENT_PROVIDER=openhuman` and restart Lella. Do not silently migrate an in-flight task to a different engine.

## Validation performed

- 190 Node tests passed with the local Lella server running.
- Four new bridge tests use a fixture executable, **not the OpenHuman engine**. They check credential isolation, one-call admission, malformed output, cancellation and action-envelope interoperability.
- TypeScript check and Next production build passed.
- No paid model calls, real authentication, SMS, purchases or application submissions were performed.
- Lella is running on localhost:3000 with the existing configured provider.

## Licensing

OpenHuman is GPL-3.0. The pinned upstream license is included beside the bridge as `OPENHUMAN-LICENSE.txt`. This addition does not relicense Lella automatically; distribution of a linked executable needs the corresponding license obligations addressed. No compiled OpenHuman artifact has been distributed.
