# Tool-routing verification

- Policy/API suite: 29 passing tests; TypeScript and production build pass.
- Live model checks: context summarization and public opening-hours research return without browser launch.
- Live action check: CIE booking request selects action intent, discovers official URLs, launches per-site Browserbase sessions, reaches personal-data boundary, then releases owned sessions. No form submitted.
- UI: inspected 1440×1000 and 360×800 screenshots. One updating task card, no browser for cheap tasks, no horizontal overflow. Uses existing design tokens. No animation added; reduced-motion behavior unchanged.
- Pure policy tests cover native-over-MCP priority, bounded tasks, known URLs, two failed fetches, image exclusion, repeated operations/states, per-target serialization, concurrency, exact payment approval and fresh trade confirmation.
- Limitations are explicitly recorded in ROUTING.md: no production identity, registered live OAuth/MCP adapters, secure credential/challenge plumbing, checkout/order-card executor, or autonomous per-target reasoning agents. Browser concurrency currently means independently scheduled tool workers. No deployment performed.
