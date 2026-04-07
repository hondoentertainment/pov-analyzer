# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **`scripts/smoke-api.mjs`** and **`npm run smoke`** (optional **`RUN_OLLAMA_TESTS=1`**, **`SMOKE_BASE_URL`**).
- **`SERVER_LOG_SILENT=1`** in `server/logger.mjs` to quiet logs in tests.

### Changed

- Multer errors (**`LIMIT_UNEXPECTED_FILE`**, other limits) return **400** JSON from upload handler.

### Documentation

- Updated [DEPLOYMENT.md](./DEPLOYMENT.md), [OPERATIONS.md](./OPERATIONS.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [TESTING.md](./TESTING.md), agent briefs (Security, QA, DevOps, Frontend), [`.agents/manifest.json`](../.agents/manifest.json), Cursor rules (`server-backend`, `qa-vitest`), [README.md](../README.md).

## [0.3.0] — 2026-04-03

### Added

- **Production API hardening:** `createApp()` in `server/app.mjs` — `X-Request-Id`, **Helmet** (production), configurable CORS allowlist (**`ALLOWED_ORIGINS`**), **`express-rate-limit`** on analyze / upload / health, structured logging (`server/logger.mjs`), centralized config (`server/config.mjs`), Multer size errors as **400** JSON, graceful shutdown in `server/index.mjs`.
- **`GET /api/health`**: `version` field from `package.json`.
- **Docker:** non-root **`nodeapp`** user, **`HEALTHCHECK`** in `Dockerfile`; Compose **`healthcheck`** for **ollama** and **app** with **`depends_on: service_healthy`**.
- **Vitest + supertest:** `server/app.test.mjs` (health, analyze validation, upload, request id).
- **UI:** React **`ErrorBoundary`**, **`aria-live`** region for streaming progress, **`role="alert"`** on analyze errors.

### Changed

- Dependencies: **helmet**, **express-rate-limit**; dev **supertest**.

### Documentation

- Updated [API.md](./API.md), [ENVIRONMENT.md](./ENVIRONMENT.md), [SECURITY-AND-PRIVACY.md](./SECURITY-AND-PRIVACY.md), [`.env.example`](../.env.example).

## [0.2.0] — 2026-04-04

### Added

- **`POST /api/analyze/stream`**: SSE progress (`start`, `progress`, `complete`, `cancelled`, `error`); UI uses this by default with **Cancel** and **Esc**.
- **`ignoreDialogueHeuristic`** on analyze requests: heuristic layer skips pronouns inside straight-quoted dialogue; new Vitest cases.
- **Zod** validation of merged model rows (`server/response-schema.mjs`); stricter system prompt (`STRICT OUTPUT RULES`).
- **Ollama `fetch` cancellation** via merged `AbortSignal` (timeout + client disconnect).
- **localStorage** session for text, POV, guidelines, toggles; **Clear saved draft**.
- **Export visible rows only** checkbox + filtered filenames.
- **Keyboard shortcuts** (Ctrl+Enter, Alt+1–4 filters, Esc).
- **Playwright** e2e (`e2e/`, `playwright.config.ts`) and CI job; **`npm run test:e2e`**.
- **Docker** (`Dockerfile`, `docker-compose.yml`, `.dockerignore`).
- **Electron stub** (`packaging/electron/`) loading `POV_URL` (default `http://127.0.0.1:8787`).
- **ADRs** under `docs/adr/`.
- **Manual GitHub workflow** `.github/workflows/ollama-smoke.yml` (Ollama + `tinyllama` + curl analyze).
- **`GET /api/health`**: `ollama.chunkLines`, `ollama.timeoutMs`.

### Changed

- **multer** upgraded to **v2.x**.
- **Temperature** for editor completions lowered to `0.2`.
- Dependencies: **zod**, **@playwright/test**.

### Documentation

- Updated [API.md](./API.md), [USER-GUIDE.md](./USER-GUIDE.md), [MODEL-CONTRACT.md](./MODEL-CONTRACT.md), [TESTING.md](./TESTING.md), [README.md](../README.md), [TASK-INDEX.md](./TASK-INDEX.md), [PACKAGING.md](./PACKAGING.md), [DEPLOYMENT.md](./DEPLOYMENT.md).

## [0.1.0] — 2026-04-03

### Added

- React + Vite UI with POV presets, custom guidelines, filters, OK collapsible, exports.
- Express API: analyze, upload, health; Ollama OpenAI-compatible integration with chunking and JSON repair.
- Heuristic fallback and Vitest golden tests.
- Documentation set under `docs/`, agent roster (`AGENTS.md`, `docs/agents/`, `.cursor/rules/`, `.agents/manifest.json`).
- GitHub Actions CI, issue/PR templates, `.env.example`.
- Production `npm start` with `SERVE_STATIC` + `dist/`; optional `VITE_API_BASE_URL` (`src/apiBase.ts`).
