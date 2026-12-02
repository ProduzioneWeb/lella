# INPS startup failure — 15 November 2026

The reported Artigiani e Commercianti task was interrupted before navigation:
its task journal recorded zero browser model calls, zero actions, no progress,
and no pending submission. The configured provider was OpenBot. Colima was
stopped and the localhost supervisor on port 4312 was unreachable.

Restarted the existing Colima instance; the existing OpenBot supervisor resumed.
No new cloud computer, purchase, login or application submission was performed.

## Error propagation fix

`browserTool` reconstructed every error except task-stop errors as a plain
`Error`, discarding `BrowserRuntimeUnavailable`. The chat route therefore could
not recognize the terminal infrastructure failure and could instead enter model
repair and return a generic navigation error. The adapter now preserves original
Error objects, including typed runtime failures and abort errors. Non-Error
throws still receive the safe generic fallback.

The regression now exercises the real browser adapter within the chat route
instead of throwing directly from a mocked worker. It covers computer startup
and CDP connection failures, asserts the typed error reaches chat, and ensures
there are only two planning/execution calls and no further model repair call,
completion event or approval event.

## Verification

- Targeted runtime/disconnect tests: 3 passed.
- Full regression suite: 277 passed, 0 failed.
- Typecheck (`npm run lint`): passed.
- Isolated production build: passed; temporary build removed afterward.
- OpenBot real isolated fixture: desktop selection, CDP reconnection, preview,
  takeover gate, resume, persistent cookie after stop/start passed.
- Fresh signed-out OpenBot computer: INPS homepage HTTP 200; clicked its actual
  Accedi link and reached the INPS authentication page with SPID, CIE and CNS.
  No model calls or credentials were used for this check.

This verifies runtime recovery and public sign-in navigation, not authenticated
completion of the Artigiani e Commercianti procedure. Colima must remain running
for the configured local computer provider. The previous error remains in chat
history; an explicit retry can start execution again.
