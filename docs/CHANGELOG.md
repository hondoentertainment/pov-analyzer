# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Scene map:** each scene as a strip of its lines, with its person, its tense, whose thoughts it gives, and links to flagged lines and tense shifts. Scenes split at `***`, `---`, `#` and chapter headings.
- **Edit this line** and **Use the suggestion** in the results, and **Save draft**. Rule checks run again at once. After a model review, the changed line waits for the next run.
- Limited third now allows a new viewpoint at each scene break.

- **Browser mode:** when no API answers, as on a static host, reviews run in the page with the same rules the API falls back to. The page says so and sends nothing. Result `mode` is `browser`.
- **Try a sample** button, shown while the text box is empty.
- Rules: possible **head-hops** in limited third, another person's inner state in first person, direct address in third person, and more interior verbs for objective third. Notes name the words they found.
- Playwright coverage for browser mode, `.docx` reading and a phone-sized screen.

### Changed

- Files are read in the browser instead of being uploaded. `POST /api/upload` is unchanged for other clients.
- First person: lines about other people are flagged only when the text has no narrator at all.
- The built-in rules ignore quoted dialogue by default. Saved drafts keep their own setting.
- **Zod 4** and **Vitest 5**, which clear the remaining npm advisories.
- CI uses Node 22 and Playwright 1.66, since older Playwright cannot install a browser on the current GitHub image.

### Fixed

- Straight single quotes: apostrophes such as `didn't` no longer hide the words between them.

## [0.4.0] — 2026-04-04

### Added

- **`src/sseParse.ts`** + **`src/sseParse.test.ts`**: shared SSE frame folding (used by the UI stream reader).
- **`scripts/verify-sse.mjs`** and **`.github/workflows/ollama-integration.yml`** (manual + weekly) for Ollama + sync analyze + stream contract checks.
- Playwright **`e2e/stream-mock.spec.ts`**: mocked **`/api/analyze/stream`** for CI without a live model.
- Optional **`OLLAMA_JSON_OBJECT`** for OpenAI-style JSON object responses from Ollama chat completions.
- **Export “Suggested rewrites”** (Markdown pairs) and **Next flagged row** / **Alt+N** navigation; review **elapsed seconds** during streaming.
- **Onboarding** details in the header; table **caption**, **`scope="col"`**, focus ring on rows for keyboard jumps.
- Heuristic dialogue stripping: **guillemets** (`« »`), **German „…“** low-high quotes, safer **curly-quote** span matching.
- Header hint for **section size** (**`OLLAMA_CHUNK_LINES`**) when health returns **`ollama.chunkLines`**.
- **`vercel.json`**: **`framework`**, **`buildCommand`**, **`outputDirectory`**, SPA rewrites; **[VERCEL-STATIC.md](./VERCEL-STATIC.md)** first-deploy checklist.
- **`scripts/smoke-api.mjs`** and **`npm run smoke`** (optional **`RUN_OLLAMA_TESTS=1`**, **`SMOKE_BASE_URL`**).
- **`SERVER_LOG_SILENT=1`** in `server/logger.mjs` to quiet logs in tests.
- **[REVERSE-PROXY.md](./REVERSE-PROXY.md)**: optional edge **authentication** (OAuth2 Proxy, Authelia, etc.).

### Changed

- **Vite** raised to **^6.4.2** (addresses prior **npm audit** advisories on the dev server).
- Multer errors (**`LIMIT_UNEXPECTED_FILE`**, other limits) return **400** JSON from upload handler.
- **CI:** non-blocking **`npm audit`** step on **`moderate`** and above.

### Documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) reference topologies; [OPERATIONS.md](./OPERATIONS.md) partial stream / cancel incidents; [ENVIRONMENT.md](./ENVIRONMENT.md), [USER-GUIDE.md](./USER-GUIDE.md), [docs/README.md](./README.md), [TESTING.md](./TESTING.md), [DEVELOPMENT.md](./DEVELOPMENT.md) (CI, releases), [ROADMAP.md](./ROADMAP.md).
- [ARCHITECTURE.md](./ARCHITECTURE.md), agent briefs, [`.agents/manifest.json`](../.agents/manifest.json), Cursor rules, root [README.md](../README.md).

### Repository hygiene

- **`.gitignore`**: `*.tsbuildinfo`; stop tracking **`tsconfig.tsbuildinfo`** in git.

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
