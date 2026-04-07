# Architecture

## High-level diagram

```mermaid
flowchart LR
  subgraph client [Browser]
    UI[Vite + React UI]
  end
  subgraph api [Local API]
    EX[Express :8787]
    H[heuristic.mjs]
    E[editor-llm.mjs]
  end
  subgraph llm [Local inference]
    OL[Ollama :11434]
  end
  UI -->|"/api proxy"| EX
  EX --> H
  EX --> E
  E -->|OpenAI-compatible POST /v1/chat/completions| OL
```

## Repository layout

| Path | Role |
|------|------|
| `src/` | React SPA: `App.tsx` (main UI), `ErrorBoundary.tsx`, `sseParse.ts` (SSE frame folding for `/api/analyze/stream`), `apiBase.ts`, `reviewExport.ts` (exports + suggested-rewrite Markdown), styles |
| `server/index.mjs` | HTTP server entry: `dotenv`, `createApp()`, graceful shutdown |
| `server/app.mjs` | **`createApp(config)`**: middleware (request id, CORS, Helmet in prod, rate limits), `/api/*` routes, optional static + SPA fallback |
| `server/config.mjs` | **`loadConfig()`**: port, document caps, CORS, JSON/upload limits, rate-limit knobs |
| `server/logger.mjs` | Structured logs; **`getRequestLogMeta(req)`** for handlers |
| `server/analyze-common.mjs` | Shared analyze body parsing, validation, heuristic fallback wiring |
| `server/heuristic.mjs` | Deterministic pronoun/POV heuristics; unit-tested |
| `server/editor-llm.mjs` | Prompt construction, JSON parse + repair, chunked Ollama calls |
| `server/heuristic.test.mjs` | Vitest tests for heuristics |
| `server/app.test.mjs` | Vitest + supertest HTTP contract tests |
| `scripts/smoke-api.mjs` | Optional **`npm run smoke`** against a running server |
| `vite.config.ts` | Dev server; proxies `/api` → `http://127.0.0.1:8787` |
| `dist/` | Production build output (`npm run build`) |

## Review pipeline

1. **Input**: Plain text from paste or upload (`.txt`, `.md`, `.docx` via `mammoth`).
2. **Normalize**: `splitLines()` preserves logical lines (handles `\r\n` / `\r`).
3. **Validate**: Character and line caps (`MAX_DOCUMENT_CHARS`, `MAX_DOCUMENT_LINES`).
4. **LLM path** (`editor-llm.mjs`):
   - Build system + user messages with target POV, optional `povGuidelines`, and numbered lines (global line indices).
   - If line count ≤ `OLLAMA_CHUNK_LINES`, one Ollama call; else sequential chunks.
   - On JSON parse failure, one **repair** call with the broken output.
   - Response merged back to one row per line: `line`, `original`, `status`, `notes`, `suggested`.
5. **Fallback**: On any thrown error from the LLM path, `heuristicAnalyze()` runs and the API returns `mode: "heuristic"` plus `llmError` metadata.

## Frontend result handling

- **Filters**: Client-side slice of `lines` (Flagged / Issues / Suggestions / Everything).
- **OK collapsible**: When not viewing Everything, OK rows can appear in a `<details>` block for scanning.
- **Export**: Full run exported (not filtered subset); see [USER-GUIDE.md](./USER-GUIDE.md).

## Production deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)**. Summary:

- **`npm run build` then `npm start`:** Express serves `dist/` and `/api` on `PORT` when `SERVE_STATIC=1` (the `start` script sets this).
- **Split deploy:** build with `VITE_API_BASE_URL` pointing at the API host; serve `dist/` from any static host.
- **Dev:** Vite on **5173** proxies `/api` → **8787**; no `VITE_API_BASE_URL` needed.
