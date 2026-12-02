# Public activation — 23 October 2026

The owner confirmed that no public domain has been chosen. Nothing is deployed by these changes. Do not enable public access merely by removing the localhost checks.

## Required configuration

1. Choose and deploy to one HTTPS origin. Set `LELLA_PUBLIC_ORIGIN` to that exact origin (no trailing slash) and `LELLA_AUTH_REQUIRED=true`. Configure Supabase's Site URL and allowed confirmation destinations accordingly.
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Enable the intended email/password and confirmation policy. The server verifies provider sessions before issuing its own HttpOnly session; anonymous keys are not privileged service-role keys.
3. Keep `LELLA_SECURE_DIRECTORY` on persistent private storage and preserve its encryption key. Current session, token, action and file storage assumes a single server process. Before horizontal scaling, migrate it to transactional shared storage and distributed idempotency/rate limits. Ephemeral serverless filesystems are not sufficient.
4. In a Google Cloud OAuth project enable Gmail and Calendar APIs. Register `<origin>/api/connections/callback` as a Web OAuth redirect. Configure the consent screen and requested scopes, add test users during testing, then complete Google's required production verification. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the server only.
5. Run real signup, confirmation, login, logout, separate-user isolation, OAuth connect/refresh/revoke tests. Approve one explicitly authorized email and calendar event and verify each in the provider account. Tests with mocked Google responses are not that evidence.
6. Build `native/LellaWatch` with Xcode (or regenerate with XcodeGen). Set an owned bundle identifier and Apple signing team for device/distribution. Pair using the HTTPS origin and a two-minute code generated in account settings. No watchOS Simulator runtime was installed during this check; physical Watch and dictation tests remain pending.

## Boundaries

No SPID/CIE federation registration is needed simply to assist a user navigating an official website and letting that user authenticate there. The prepared direct identity-provider integrations remain inactive until their own registration/credentials are supplied. Browser assistance still needs service-specific verification; it does not guarantee appointment availability or replace required in-person steps.

PDF/image/text input now reaches the model. This does not yet upload those documents into external government or marketplace forms. Gmail and Calendar writes require an exact-action approval and provider confirmation. No CRM integration is activated. Passport, ID, residency, doctor selection and bookings remain separate real-service verification work, not completed by configuring OAuth.
