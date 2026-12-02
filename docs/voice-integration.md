# Lella voice

Independent implementation using the installed official OpenAI SDK, not copied Bops source.

- `OPENAI_API_KEY` remains server-side. Optional `LELLA_VOICE_MODEL` defaults to `gpt-live-1`.
- User opens **Parla con Lella**, then **Avvia chiamata**. HTTPS (or localhost) and microphone permission are required.
- WebRTC sends audio to OpenAI. Recording storage is disabled. Never dictate secrets; use the existing secure forms.
- Client delegations use the same conversation and `/api/chat` executor as text. Browser state and execution approval gates remain unchanged. Voice cannot approve a consequential action via the approval API.
- Mute disables microphone tracks. End/navigation closes tracks, peer connection and sends session.close. Already-running tasks remain in the chat.
- Five-minute client timer and 15-second server startup cooldown; no automatic reconnect. This is not a server-enforced monetary budget. Background browser suspension can delay the timer.
- No paid Orgo computer is launched or renewed by this change.

Verification: `npm test`, `npm run lint`, production build; `node scripts/verify-voice-ui.mjs` for responsive layout/error recovery. That UI test stubs an API failure and does not prove a real voice conversation.

Verified on 4 November 2026: 210 tests passed, typecheck and production build passed; desktop1440/mobile360 screenshots inspected with no horizontal overflow. Real GPT-Live WebRTC session established using a synthetic test microphone; mute and hang-up passed. Human speech recognition, spoken answer quality and end-to-end spoken browser-task execution remain unverified. No extra browser runtime changes were made.
