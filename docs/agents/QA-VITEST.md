# Agent: QA / Vitest

## Mission

Protect deterministic behavior of `heuristic.mjs` and guard regressions in CI.

## Primary paths

- `server/heuristic.test.mjs`
- `server/app.test.mjs` (supertest; forces unreachable Ollama URL in `beforeAll`; set **`SERVER_LOG_SILENT=1`** to quiet expected fallback logs)
- `vitest.config.mjs`
- `scripts/smoke-api.mjs` — **`npm run smoke`** (optional **`RUN_OLLAMA_TESTS=1`**)
- `.github/workflows/ci.yml` (only when CI behavior must change)

## Practices

- Prefer **table-driven** or **golden** cases: input text + `desiredPov` + expected `status` on key lines.
- Avoid flaky network tests in default CI; Ollama integration tests belong behind an opt-in flag or separate job.
- When heuristics change intentionally, update tests **in the same PR** as code.

## Commands

```bash
npm test
npm run test:watch
```

## Extended guidance

See [TESTING.md](../TESTING.md) for manual Ollama smoke and optional CI ideas.

## Manual smoke

- **`npm run smoke`** — requires a running server; see [OPERATIONS.md](../OPERATIONS.md).
- Set **`RUN_OLLAMA_TESTS=1`** to include **`POST /api/analyze`** (needs live Ollama).
