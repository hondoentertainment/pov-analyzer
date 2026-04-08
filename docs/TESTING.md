# Testing

## Automated (default)

```bash
npm test
```

- **Runner:** Vitest (`vitest.config.mjs`).
- **Scope:** `server/heuristic.test.mjs` (heuristic golden cases); `server/app.test.mjs` — HTTP API smoke tests via **supertest** (`createApp`, health `version`, analyze validation, upload, `X-Request-Id`). Rate limits are skipped under Vitest (`VITEST=true`).
- **CI:** `.github/workflows/ci.yml` runs `npm ci`, `npm test`, `npm run build`, and **`npm run test:e2e`** (Playwright against `npm run build` + static server).

### End-to-end (Playwright)

```bash
npx playwright install chromium   # once per machine
npm run test:e2e
```

- Config: `playwright.config.ts`, tests in `e2e/` (including **`stream-mock.spec.ts`**, which mocks **`/api/analyze/stream`** so CI does not need Ollama).
- Starts the production server (`SERVE_STATIC=1`) automatically unless `CI` reuse is disabled.

### Optional smoke script (running server)

```bash
npm start   # or dev / Docker — server must listen first
npm run smoke
```

- **`SMOKE_BASE_URL`** — default `http://127.0.0.1:8787`.
- **`RUN_OLLAMA_TESTS=1`** — also runs **`POST /api/analyze`** (needs reachable Ollama + model).

### Optional Ollama workflows

- **`ollama-smoke.yml`** — **workflow_dispatch** only: Ollama + `tinyllama` + sync **`POST /api/analyze`**.
- **`ollama-integration.yml`** — **workflow_dispatch** or **weekly** schedule: same stack plus **`node scripts/verify-sse.mjs`** to assert **`/api/analyze/stream`** emits **`start`** and a terminal event.

### Adding heuristic tests

1. Add cases to `server/heuristic.test.mjs`.
2. Prefer **small, stable** input strings and assert `status` / substring of `notes`.
3. Run `npm test` before pushing.

## Manual / integration (Ollama)

Not run in CI by default (no Ollama service in the standard workflow).

### Local smoke

1. Start Ollama; `ollama pull` your `OLLAMA_MODEL`.
2. `npm run dev` → run one review in the UI, or:

```bash
curl -s http://127.0.0.1:8787/api/health
curl -s -X POST http://127.0.0.1:8787/api/analyze ^
  -H "Content-Type: application/json" ^
  -d "{\"text\":\"I watched her go.\",\"desiredPov\":\"first\"}"
```

(PowerShell: use `curl.exe` or single-line JSON.)

### Optional CI with Ollama (maintainers)

If you add a dedicated workflow:

- Use a job service container or install step for Ollama (platform-specific; Linux runners are easiest).
- Pull a **small** model to keep minutes down.
- Run a **single** short `POST /api/analyze` or call `editor-llm` in a tiny script.
- Do not block default PR CI on this job until it is reliable.

Document any new workflow in [DEVELOPMENT.md](./DEVELOPMENT.md) and [CHANGELOG.md](./CHANGELOG.md).

## End-to-end (browser)

Playwright tests live under `e2e/`; see **End-to-end (Playwright)** above.
