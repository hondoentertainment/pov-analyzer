# Agent: Backend / LLM

## Mission

Maintain the Express API, heuristic engine, and Ollama integration: reliability, limits, and JSON contracts.

## Primary paths

- `server/index.mjs` — HTTP server entry: `dotenv`, `createApp()`, graceful shutdown (see [DEPLOYMENT.md](../DEPLOYMENT.md))
- `server/app.mjs` — **`createApp(config)`**: middleware, `/api/*` routes, static SPA when `SERVE_STATIC`
- `server/config.mjs` — **`loadConfig()`**: port, limits, CORS, rate limits, body/upload sizes
- `server/logger.mjs` — structured request/error logging
- `server/heuristic.mjs`, `server/editor-llm.mjs`, `server/analyze-common.mjs`
- `server/*.test.mjs` — extend **`app.test.mjs`** for HTTP contracts; **`heuristic.test.mjs`** for rules

## Invariants

- **`POST /api/analyze`** and streaming **`POST /api/analyze/stream`** return the shapes documented in [API.md](../API.md).
- **`povGuidelines`** capped at 8000 chars server-side.
- **Env vars** must stay finite after parsing (no `NaN` limits); use same patterns as `envInt` / `ollamaConfig`.
- **Chunking** must preserve **global** line numbers in prompts and merged output.

## Before finishing

- Log errors without dumping full user manuscripts.
- Run `npm test` if `heuristic.mjs`, `app.mjs`, or `analyze-common.mjs` changed.
- Update [API.md](../API.md) and [ENVIRONMENT.md](../ENVIRONMENT.md) when routes or env behavior change.

## Ollama specifics

- OpenAI-compatible: `POST {OLLAMA_BASE_URL}/v1/chat/completions`
- Repair pass is a second completion; keep temperature modest and prompts deterministic enough for JSON.
