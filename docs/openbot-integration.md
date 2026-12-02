# OpenDots/OpenBot integration

Pinned source: CopilotKit/OpenBot b6932d31a8d6e7896c15139dfc27a6c6911deb27.
Lella reuses the OpenDots computer/supervisor architecture, not its chat application.

## Execution boundary

OpenBot owns persistent Chromium profiles and Docker computer lifecycle. A private
CDP adapter connects Lella's existing Playwright executor to the browser. Lella remains
the sole action executor and owns approvals, secure forms and manual takeover.
OpenBot's separate action/shell/file APIs are not exposed by this adapter. Its native
human-control protocol is not used. Existing compact previews remain unchanged.

Each owner/task key has a separate computer identity and HMAC-derived computer token.
Master credentials stay server-side. Supervisor and mapped computer ports are local.
The supervisor holds the Docker socket and must remain a trusted private service.
Profiles contain authenticated browser state in Docker volumes; protect the host disk.
Stopping preserves the profile. Account deletion must also erase the owner's volumes.

A browser restart does not guarantee restoration of in-flight pages, session cookies,
OTPs, or portal sessions. Reattachment refuses a blank replacement browser; it does not
replay submissions. Host-bound passkeys and CIE hardware are not available in Docker.
This integration alone does not improve model planning or guarantee website success.

## Setup

Generate separate random 32-byte secrets in `.env.local`:
`LELLA_OPENBOT_SUPERVISOR_TOKEN` and `LELLA_OPENBOT_COMPUTER_SECRET`.
The local supervisor address defaults to http://127.0.0.1:4312.

```sh
docker compose --env-file .env.local -f deployment/openbot/compose.yml --profile build build
docker compose --env-file .env.local -f deployment/openbot/compose.yml up -d supervisor
node scripts/verify-openbot.mjs
```

Only after successful verification, select `LELLA_BROWSER_PROVIDER=openbot` and
rebuild/restart Lella. Existing sessions keep their original provider. Roll back by
selecting `local` and restarting; do not delete profile volumes during rollback.

The verification script uses a synthetic page and no model calls. It checks connection,
same-page reattachment, preview capture, takeover blocking, resume and persistent cookie
after stop/start. It never requests an OTP or submits a real application.

## Current verification — 2026-11-04

OpenBot is activated through `LELLA_BROWSER_PROVIDER=openbot` for new controlled browser tasks. Existing sessions retain their provider. Lella was restarted using `.next-booking`.

Passed real isolated-computer tests: CDP connection, same-page reconnection, compact preview, takeover blocking, resumption, persistent cookie after stop/start. Real public navigation passed from example.com to IANA's Example Domains page; evidence is in `output/verification/openbot-public.json`. These tests used no paid model calls. Four adapter regression tests passed.

The image build now bounds Bun installation to 180 seconds and eight concurrent downloads. Disk exhaustion previously produced empty image files: verify exported image files, not merely the build exit code. Keep ample free disk space for layer export; do not activate an image until the live verifier passes.

Local Docker tooling is installed under `/opt/homebrew/lib/docker/cli-plugins`; this session used a temporary Docker config pointing there and the existing Colima socket. The supervisor is bound to localhost, with restart-unless-stopped; Colima must be running after a host reboot. This is a self-hosted Linux computer on the Mac, not rented cloud compute. Model calls remain billable. Real merchant checkout and universal website compatibility remain unverified.
