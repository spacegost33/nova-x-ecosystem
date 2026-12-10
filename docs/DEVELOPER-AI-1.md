# Developer + AI 1 — 1.0.0-developer-ai.1

Based on Meet 1. All prior source files retained; existing database record kinds are unchanged except additive schema fields. No new runtime dependencies or required environment variables. Registration and mail setup unchanged.

## Developer
- Project workspace with repository URLs, project-linked snippets, documentation, manual tests, issues, deployment records and saved scoped API requests; per-project progress.
- Code Studio: local text import up to 30,000 bytes, project and filename filter, language selection, line/character count, raw source preservation, language-aware export, copy. No executable code sandbox, cloud terminal or repository synchronization.
- API Studio tests GET /api/v1/tasks with existing owner-scoped revocable API keys. Saves request names, project and expected status; no API key persistence. Reports status and client-observed latency. No arbitrary URL proxy or live GitHub operations.
- Local JSON format/minify/validate; manual test results and deployment records remain user-entered, not a CI or deployment engine.

## AI
- General, Coding, Study, Writing, Research modes use bounded mode-specific instructions for external providers. Research does not browse or retrieve sources. No proprietary NOVA model, image/audio inputs, live search, autonomous actions, or implicit cross-product access.
- Search, pin, rename, trash, export and save conversations; reusable prompts and saved outputs. Plain-text response rendering, no executable HTML. Recent context limited to 20 messages/64,000 characters, history persisted up to 40 messages and 200,000 serialized characters (oldest entries removed if necessary). Individual messages limited to 8,000 characters. A provider response is retained in the active workspace if persistence fails; retry Save conversation, not Send. Navigation discards unsaved in-memory state.
- External providers are server-configured only (existing Gemini, Grok, DeepSeek, Groq, OpenRouter, OpenAI adapters). Explicit consent; provider changes require renewed consent. API keys never sent to browser. Provider requests do not automatically include other NOVA data. Chat history stored in account database, not E2EE. No real provider call verified; provider-specific model compatibility and costs require deployment testing. Existing legacy history exceeding new limits may need manual export/shortening.
- To enable an external model later, set its existing *_API_KEY and *_MODEL environment variables on Render. No credentials bundled. Do not enable public registration until security and cost controls are reviewed. Existing per-account request rate limit is not a spending cap.

## Acceptance checks
Run npm run build and npm test on Node 22.16+. SQLite and mocked provider responses tested locally. PostgreSQL integration is skipped without its test configuration. Real browser interactions, provider connectivity, actual cross-network media and production infrastructure are unverified. Product core refinement is not production readiness. Security review and all prior pending integrations remain open.
