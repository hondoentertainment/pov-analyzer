# POV Analyzer

Local web app for **line-by-line point-of-view review** of prose. Paste text or upload `.txt` / `.md` / `.docx`. The UI talks to a small **Express** API, which calls **Ollama** on your machine (OpenAI-compatible `/v1/chat/completions`). No cloud LLM is used unless you change the stack.

Without a server it still works: the page runs built-in rules in the browser, for pronoun slips, inner thoughts and head-hopping. That makes a static deploy useful on its own ([docs/VERCEL-STATIC.md](./docs/VERCEL-STATIC.md)).

## Quick start

1. Install and start [Ollama](https://ollama.com), then pull a model (example):

   ```bash
   ollama pull llama3.2
   ```

2. In the project folder:

   ```bash
   npm install
   npm run dev
   ```

3. Open **http://localhost:5173** (Vite proxies `/api` to the API on port **8787**).

**Production-style (single port):** `npm run build` then `npm start` → open **http://127.0.0.1:8787**. See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

4. Optional: copy [`.env.example`](./.env.example) to `.env` and adjust Ollama or document limits.

## Documentation

| Resource | Description |
|----------|-------------|
| **[docs/README.md](./docs/README.md)** | Full documentation index (architecture, API, env, user guide, troubleshooting) |
| **[docs/TASK-INDEX.md](./docs/TASK-INDEX.md)** | “I want to…” → right doc first |
| **[docs/MODEL-CONTRACT.md](./docs/MODEL-CONTRACT.md)** | Ollama prompt + JSON shape (for maintainers) |
| **[AGENTS.md](./AGENTS.md)** | AI / human **agent roles** and collaboration rules |
| **[docs/AGENT-PLAYBOOK.md](./docs/AGENT-PLAYBOOK.md)** | How to run **multi-agent** workflows safely |
| **[docs/agents/](./docs/agents/)** | Per-agent briefs (Orchestrator, Backend, Frontend, QA, Docs) |
| **[CONTRIBUTING.md](./CONTRIBUTING.md)** | Contribution workflow |

Cursor loads project rules from **`.cursor/rules/*.mdc`**.

## Environment variables

Create a `.env` file in the project root (see [`.env.example`](./.env.example)). Full reference: **[docs/ENVIRONMENT.md](./docs/ENVIRONMENT.md)**.

| Variable | Default | Purpose |
|----------|---------|---------|
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama API base |
| `OLLAMA_MODEL` | `llama3.2` | Model tag |
| `OLLAMA_TIMEOUT_MS` | `300000` | Per-request timeout (ms) |
| `OLLAMA_CHUNK_LINES` | `100` | Lines per model call (long docs are split) |
| `MAX_DOCUMENT_LINES` | `8000` | Hard cap on line count (clamped to a safe range if invalid) |
| `MAX_DOCUMENT_CHARS` | `500000` | Hard cap on character count (clamped if invalid) |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | API + Vite dev server |
| `npm run build` | Typecheck + production client build |
| `npm start` | API + built UI from `dist/` on `PORT` (default 8787) |
| `npm run preview` | Preview Vite build only (no API) |
| `npm test` | Run **Vitest** golden tests for the heuristic layer |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | **Playwright** tests (builds + serves app on 8787) |

## Features (summary)

- **Scene map** of person, tense and viewpoint, and fixing lines beside their notes.
- **Ollama** full review with **chunking**, **JSON repair**, and **Zod** validation of returned rows; stricter prompt rules for valid JSON.
- **Streaming analyze** (`/api/analyze/stream`) with **section progress**, **Cancel**, and **Esc**; SPA uses streaming by default.
- **Custom POV / house rules**; optional **ignore dialogue** for the **heuristic** pass (on by default).
- **Heuristic fallback** if Ollama errors (with **`llmError`** in the UI).
- **localStorage** draft + **clear**; **exports** full or **visible-rows-only**; **keyboard shortcuts** (see [USER-GUIDE](./docs/USER-GUIDE.md)).
- **Filter** lines and **collapsible OK** block; **Docker Compose** + optional **Electron** shell under `packaging/electron/`.
- **Privacy:** local Ollama + API; see [docs/SECURITY-AND-PRIVACY.md](./docs/SECURITY-AND-PRIVACY.md).

## Packaging (optional)

See **[docs/PACKAGING.md](./docs/PACKAGING.md)** for Tauri, Electron, and Docker-style distribution notes. This repo does not ship a packaged binary.

## Tests

- **Vitest:** `server/heuristic.test.mjs` (rules) and `server/app.test.mjs` (HTTP API via supertest; no live Ollama required).
- **Playwright:** `npm run test:e2e` (shell, health JSON, mocked stream, browser mode).
- **Manual smoke:** with the server running, `npm run smoke` checks `/api/health`. Set **`RUN_OLLAMA_TESTS=1`** to also POST `/api/analyze` (requires Ollama). See [docs/OPERATIONS.md](./docs/OPERATIONS.md).

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs unit tests, production build, and **Playwright** e2e on pushes and PRs to `main` / `master`. Optional **Ollama** smoke: run **Ollama smoke (manual)** workflow in the Actions tab.
