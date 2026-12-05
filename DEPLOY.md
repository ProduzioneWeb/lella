# Deploying the Lella app (Vercel + Supabase)

This describes the hosted mode added for real users. The local preview (`npm run dev`,
`npm run worker`, `.local/secure`) keeps working unchanged when `LELLA_STORAGE` is unset.

## What changes in hosted mode (`LELLA_STORAGE=supabase`)

| Area | Local preview | Hosted (Vercel) |
|---|---|---|
| Identity | HttpOnly owner cookie, optional Supabase login | Supabase Auth required: email + password, or magic link / email code. Session is a sealed (AES-256-GCM) HttpOnly cookie bound to the verified Supabase user ID, 7 days |
| Storage | Encrypted files in `.local/secure` | Same AES-256-GCM records, stored as ciphertext in Supabase Postgres (`lella_records`); attachments and generated files in `lella_blobs`, fetched only when opened |
| Isolation | Per owner cookie | Owner key derived server-side from the verified user ID; each request loads only that user's rows; RLS on every table (`user_id = auth.uid()`), anon has no table access |
| Routines/jobs | `npm run worker` loop | Vercel Cron → `GET /api/cron/routines` (Bearer `CRON_SECRET`), every 5 minutes |
| Browser | Local Chrome by default | Only Browserbase (`LELLA_BROWSER_PROVIDER=browserbase` + keys); otherwise browser tools fail closed with a clear message |
| Code sandbox | Optional Docker | Always off |
| Limits | — | Per-user model-call limits (30 / 10 min, 200 / day by default), shared across instances; existing input size limits; auth attempts limited per IP and per email |

Routine safety rules are unchanged: background jobs are delegated read-only research or
drafting (no buying, sign-in, booking or sending), catch-up is capped at five minutes so an
outage never replays old routines in a burst, a cancelled job is never delivered, and an
interrupted job is marked "interrupted" and surfaced, never replayed. One cron runner at a
time (a 270 s lock); each run stops claiming new jobs after 150 s.

### Why records instead of one table per entity

The domain code (threads, projects, routines, jobs, notes, approvals, memories, profile)
already stores typed, validated, encrypted records keyed by owner and name. Hosted mode keeps
that tested logic and its application-layer encryption and swaps only the storage backend, so
the database never sees plaintext conversations, documents or saved logins. A relational
schema per entity can come later if server-side querying is needed.

### Why secret-gated functions instead of the service-role key

The server reaches Postgres through `SECURITY DEFINER` functions (`lella_records_load`,
`lella_record_put`, `lella_record_delete`, `lella_blob_get`, `lella_records_by_name`,
`lella_rate_hit`) called with the anon key plus `LELLA_SERVICE_SECRET`. The database stores
only the SHA-256 of that secret (`private.service_secret`). Treat `LELLA_SERVICE_SECRET` like a
service-role key: server-only, never `NEXT_PUBLIC_`. Every write is pinned to the row's
original `user_id`.

## Setup

1. Create a Supabase project and apply `supabase/migrations/*.sql`.
2. Generate four secrets: `openssl rand -hex 32` each for `LELLA_SERVICE_SECRET`,
   `LELLA_SESSION_SECRET`, `LELLA_SECURE_KEY`, `CRON_SECRET`.
3. Register the service secret hash (SQL editor), replacing the placeholder with
   `printf %s "$LELLA_SERVICE_SECRET" | sha256sum`:
   `insert into private.service_secret(hash) values (decode('<hex>','hex')) on conflict (id) do update set hash = excluded.hash;`
4. Supabase → Authentication → URL Configuration: Site URL = the deployment origin;
   add `<origin>/app/accedi` to Redirect URLs (magic links and signup confirmations land there).
5. Supabase → Authentication → Emails: the built-in mailer only delivers to members of the
   Supabase organization and is heavily rate-limited. For other users configure custom SMTP
   (for example Resend). Optionally add `{{ .Token }}` to the Magic Link template so users can
   type the code instead of opening the link.
6. Vercel project environment (Production):

   | Variable | Value |
   |---|---|
   | `LELLA_STORAGE` | `supabase` |
   | `LELLA_AUTH_REQUIRED` | `true` |
   | `LELLA_PUBLIC_ORIGIN` | exact https origin, no trailing slash |
   | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | from the Supabase project |
   | `LELLA_SERVICE_SECRET`, `LELLA_SESSION_SECRET`, `LELLA_SECURE_KEY`, `CRON_SECRET` | step 2 |
   | `ANTHROPIC_API_KEY` | required for chat |
   | `BROWSERBASE_API_KEY`, `BROWSERBASE_PROJECT_ID`, `LELLA_BROWSER_PROVIDER=browserbase` | optional, enables browser tasks |
   | `LELLA_CHAT_LIMIT_10M`, `LELLA_CHAT_LIMIT_DAY` | optional per-user rate-limit overrides (defaults 30 / 10 minutes and 200 / day) |
   | `LELLA_CHAT_MAX_CALLS`, `LELLA_CHAT_MAX_INPUT_CHARS`, `LELLA_CHAT_MAX_TURN_CHARS` | optional per-turn model-call caps (defaults 15 calls, 100k chars per call, 800k cumulative). Zero or invalid values keep these defaults |

7. Deploy (`vercel deploy --prod`). `vercel.json` sets the region (fra1, next to
   eu-central-1), the cron and `maxDuration: 300` for chat and cron.
   The 5-minute cron requires a Vercel Pro plan; on Hobby change the schedule to daily
   (for example `0 7 * * *`), and routines then run once a day.

Changing `LELLA_SECURE_KEY` makes existing records unreadable; rotate only with a migration.
The waitlist flags (`WAITLIST_ENABLED`, `PRIVACY_APPROVED`, `SITE_LAUNCH_APPROVED`) are
independent and stay off; the landing page and `/app` remain `noindex`.

## Verify

- `/` loads; `/app` redirects to `/app/accedi` when signed out; `/api/*` returns 401/403.
- Sign up or sign in, send a chat message, reload: history persists.
- `curl -H "Authorization: Bearer $CRON_SECRET" <origin>/api/cron/routines` → `{"processed":n}`.
- `npm run lint`, `npm run build`, `npm test` (the hosted-mode tests are in
  `tests/hosted-storage.test.mjs` and need no network).
