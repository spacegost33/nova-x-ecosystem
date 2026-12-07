# NOVA-X architecture and developer handoff

## Design decision

A modular monolith: one deployment, a shared relational database and independent product modules. This deliberately replaces the previous Expo/NestJS/Prisma split with browser-native modules and a small Node HTTP server. For a first web-first build this keeps deployment simple and enables real local backend testing without installing a full dependency tree. Native Android/iOS clients can use the API later; native app source is not included. If the project grows, extract product services behind the API boundary rather than introducing microservices prematurely.

```text
NOVA-X/
  web/
    index.html                   Public HTML shell
    app.js                       Router, unified nav, session and shared state
    styles.css                   Shared responsive brand design
    assets/                      Orbit SVG, OS-compatible icon PNGs
    core/                        API client, UI helpers, record editor, algorithms
    products/
      life/index.js              LO
      learn/index.js             NL
      finance/index.js           NF
      health/index.js            NH
      cloud/index.js             NC
      connect/index.js           CN
      meet/index.js              NM
      store/index.js             NS
      developer/index.js         ND
      pay/index.js, upi.js        NP
      ai/index.js                AI
      account/index.js           NA
      admin/index.js             AD
    manifest.webmanifest         Installation metadata
    sw.js                        Offline notice (private API responses never cached)
  server/
    index.js                     HTTP routing, static assets, security headers
    core/
      db.js                      PostgreSQL/SQLite adapters and additive schema
      auth.js                    Passwords, sessions, admin bootstrap
      schema.js                  Shared typed validation helpers
      records.js                 Owner-scoped record API and note history
      util.js                    Input validation, errors, UUIDs and hashing
    products/<product>/          Product schemas and/or dedicated API handlers
  tests/                         Domain, live HTTP, DOM smoke, optional PostgreSQL
  scripts/check.mjs               Syntax and import verification
  docs/                          Deployment, architecture, coverage, acceptance
  render.yaml                    One-service Blueprint
  .env.example                   Environment configuration template
  .github/workflows/ci.yml        Automated CI
```

## Brand system

Orbit folded ribbon N with orbital ring and star. SVG vector for the logo and favicon, generated PNG fallbacks for installable icons. Wordmark uses Oxanium, body uses Inter, with system fallbacks if font CDN unavailable. Space Black `#0B0B14`, Cloud White `#F5F7FF`, Nova Purple `#8B5CF6`, Neon Violet `#D946EF`. The global wordmark remains purple; each product has its own workspace accent:

| Product | Color |
|---|---|
| Life OS | #EF4444 |
| Learn | #F97316 |
| Store | #FACC15 |
| Health | #22C55E |
| Finance | #06B6D4 |
| Cloud | #3B82F6 |
| Connect | #6366F1 |
| Meet | #8B5CF6 |
| Developer | #EC4899 |
| Pay | #14B8A6 |
| AI | #D946EF |
| Account | #A78BFA |
| Admin | #94A3B8 |

## Data and API boundaries

`nx2_users` + hashed `nx2_sessions` for identity. `nx2_records` is a validated polymorphic document table with owner, kind, typed data JSON serialized as text, optimistic revision and trash flag. Each product declares its own fields in `server/products/<product>/schema.js`, not a single untyped category field. References are checked for owner and expected kind; shared files have separate access control. Specialized tables support file storage/shares, messages, community members/posts, meeting rooms/signals, marketplace listings/orders, API key digests, admin roles and note versions. UUIDs are server-generated. Old Prisma tables are never dropped. This is a starter data model, not a full production event-sourced architecture.

API calls use same-origin cookies with HttpOnly, SameSite and Secure in production. Passwords use scrypt with random salt; sessions and API keys are stored as digests. No service can access an arbitrary user's records through the record API. Origin checking and in-process rate limiting are included, not a complete security audit.

- `GET /health`, `GET /api/session`, `POST /api/login`, `/api/register`, `/api/logout`.
- `GET /api/schemas`, `GET/POST /api/records`, `PATCH/DELETE /api/records/:id`, `GET /api/records/:id/history`.
- Dedicated routes under `/api/files`, `/api/connect`, `/api/meet`, `/api/store`, `/api/developer`, `/api/ai`, `/api/account`, `/api/admin`.
- `GET /api/v1/tasks`: scoped read-only developer endpoint with revocable bearer key.

## Cross-product functionality

- Mission Core linked tasks and habits → goal progress and dashboard analytics; linked tasks → focus sessions.
- Chronos includes personal events, tasks, goals, planned blocks, Learn exam dates, Health training dates and Meet schedules.
- Learn assignments/exam subjects offer task creation into Life OS.
- NOVA Cloud owned files can be attached to tasks, notes, journal, learning records and receipts; free Store purchases grant file access.
- NOVA Pay manual records can be copied into Finance as explicitly manual transactions.
- Health Quest reads saved activity distance, steps and workout repetitions. XP is a separate Health measure; no unified cross-product reward ledger yet.
- NOVA Connect and Meet share account identities and blocking rules.
- Account preferences affect theme, accent, reduced motion, week start, quiet hours and Life OS achievements. Time zone is stored but most scheduling uses browser-local dates, not a full timezone-aware engine.
- NOVA AI external adapters receive only the user's explicit chat messages; autonomous cross-product access and own models remain future work.

## Incremental development workflow

1. Identify product and exact workspace. For frontend UI modify its `web/products/<id>/index.js` (or split it into more feature files as it grows). For domain rules add pure functions to `web/core/domain.js` or a product-local domain file. For fields update that product's `server/products/<id>/schema.js`; add migrations for schema changes as needed. Dedicated endpoint changes stay in that product's `routes.js`.
2. Add or update focused tests. `npm run build`, `npm test` and CI.
3. Commit specific files with a product code and descriptive message. Do not rewrite the whole project for minor changes.
4. Deploy to a test service, run the appropriate acceptance checks, then promote.

## Production limitations and hardening

The alpha uses a limited database-backed attachment store (1 MiB/file, 10 MiB/account) rather than object storage. No encryption-at-rest implementation beyond provider capabilities; no E2E chat encryption. No email verification, reset, MFA, comprehensive audit trail, moderation/reporting system, distributed rate limiter, robust transaction batching or background job service. Quota checks and multi-step writes have possible concurrency races. Settings export is not a complete GDPR/DPDP compliance process. Financial records are approximate personal bookkeeping in INR, not a financial ledger. Use a security review, a migration strategy, transaction handling, secure object storage, pagination, backups and restore drills before production. Keep registration closed while testing.
