# Orgo controlled browser adapter

Status: activated for the explicitly authorized, owner-bound computer. Live navigation, screenshot streaming, gated manual input, takeover/resume preserving form values, and approval before a controlled local form action passed. The chat-driven navigation test opened example.com and followed its link to IANA in the embedded card. It exposed pre-existing research/context routing and source-evidence handoff issues; these were corrected and the final delivery retest passed. SSH provisioning was explicitly approved. No new cloud computer or paid renewal is performed by this adapter.

## Architecture

Set `LELLA_BROWSER_PROVIDER=orgo` only after provisioning and verification. `createBrowser` connects Chromium through a localhost-only SSH tunnel, retaining the established browser worker, tool policies, approval executor, secure forms, compact preview and manual input API. No separate agent loop or managed Orgo chat completion call is introduced. Existing OpenBot and Browserbase providers remain available.

Orgo's managed chat endpoint documents no before-action approval callback or read-only tool restriction. It is therefore not used for authenticated or consequential workflows. Official references: https://www.orgo.ai/openapi.json and https://docs.orgo.ai/guides/ssh .

## Explicit provisioning

An operator must associate an encrypted `orgo-computer` secure-store record with the authenticated Lella owner. The `OrgoBinding` type contains the computer ID, API key, SSH hostname/port, absolute dedicated private-key and known-hosts paths, and absolute expiration time. Do not place these values in chat, model arguments, URLs, client bundles or logs. The adapter deliberately does not fall back to the developer's `~/.config/orgo/key` for arbitrary users.

After permission to enable SSH:
1. Generate a dedicated SSH key for the one approved Orgo computer.
2. POST its public key to `/api/computers/{id}/ssh` with the authorized Orgo key; follow any documented restart requirement.
3. Retrieve the remote SSH host public key through the authenticated Orgo bash endpoint and write a dedicated known-hosts file, mode 600. Never disable host-key verification or trust unauthenticated ssh-keyscan alone.
4. Store the binding with `putSecure(owner,'orgo-computer',binding)`. Never bind the same computer to unrelated owners.
5. Enable the provider and verify a public read-only task, same-session takeover/resume, secret-field handling, and an approval-required action on a controlled test page.

## Lifecycle and boundaries

- One active Orgo browser session per owner. Other tasks receive a conflict rather than silently sharing a desktop.
- Provider expiration bounds the local session. A stopped, missing or expired computer fails closed.
- Restart recovery reconnects to the existing browser; it does not bootstrap a replacement browser or replay an uncertain submission.
- Closing a Lella session disconnects the tunnel, not the cloud computer. The originally authorized provider expiration remains in force. Stop/delete billing lifecycle should be exposed explicitly before production launch.
- Local SSH and Chromium on the Linux computer are required. This adapter needs a long-running Node server, not an ephemeral serverless function.
- Authentication methods involving a physical device, CAPTCHA or unsupported browser features can still require human participation.
- This does not establish support for every website or every task. No end-to-end success claim until live tests pass.

## Verification (2026-11-03 UTC)

- 208 automated tests pass; TypeScript check and production build pass.
- Real cloud Chromium test: navigation, rendered frame, manual-input gate, takeover, resume retaining fixture values, and approval before a local test-form action passed. No real payment or external form was submitted.
- Explicit embedded/controlled-browser requests bypass hosted research classification and cannot be assigned a context-only plan. Observed browser pages enter the same retrieved-source registry used by chat grounding.
- Existing provider authentication is owner scoped. This is provisioned for the approved local account, not automatic cloud-computer provisioning for every production user. Additional users need their own binding, credentials and authorized compute.
- Approved computer expiry: 2026-11-03 23:38:51 UTC (2026-11-04 00:38:51 Europe/Rome). No renewal or replacement is automatic.

Final chat retest passed: Lella inspected the existing Orgo page after server restart, returned “IANA-managed Reserved Domains” with https://www.iana.org/domains/reserved, and kept the compact preview and takeover control available. Evidence: `output/orgo-chat-live.png`. This demonstrates this read-only task, not universal website compatibility.
