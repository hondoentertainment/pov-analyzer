# Operations runbook

For **self-hosted** or **LAN** deployments of POV Analyzer (API + UI + Ollama on your infrastructure).

## Health

- **`GET /api/health`** — process up, **`version`** (deploy verification), Ollama probe result, configured **`limits`**, **`serveStatic`** flag.
- Expect **`ollama.up: true`** when Ollama is reachable at `OLLAMA_BASE_URL`.
- Every response includes **`X-Request-Id`**; pass the same header from clients if you need cross-service tracing.

## Logs

- **API:** Stdout/stderr from `node server/index.mjs` (or your process manager).
- With **`NODE_ENV=production`**, the server emits **one JSON object per line** (`time`, `level`, `msg`, metadata). Parse with your log stack; avoid shipping raw logs to untrusted third parties if manuscripts are sensitive.
- **Do not** log full request bodies; stack traces may contain snippets—rotate logs and restrict access.

## Common incidents

| Symptom | Checks |
|---------|--------|
| UI loads, reviews always heuristic | Ollama running? `ollama.up` in health? Model pulled? |
| 502 / timeout from user perspective | Raise `OLLAMA_TIMEOUT_MS`, reduce `OLLAMA_CHUNK_LINES`, or use a faster model. |
| `parse_failed` in UI | Model not following JSON; try instruct-tuned model or lower chunk size. |
| `dist/` not served | Run `npm run build`; `SERVE_STATIC=1` (set by `npm start`). |
| Wrong API host from browser | Rebuild client with `VITE_API_BASE_URL` for split deploy; see [DEPLOYMENT.md](./DEPLOYMENT.md). |
| **429** Too Many Requests | Per-IP rate limits on analyze / upload / health; see **`RATE_LIMIT_*`** in [ENVIRONMENT.md](./ENVIRONMENT.md). For load tests set **`DISABLE_RATE_LIMIT=1`** (not for production). |
| CORS errors in browser | Split deploy: set **`ALLOWED_ORIGINS`** to include the SPA origin. |
| Spinner stuck / **partial stream** | Client disconnected? Check **`X-Request-Id`** in browser devtools and matching JSON log line on the server. If Ollama hung, restart Ollama or raise **`OLLAMA_TIMEOUT_MS`**. Re-run review; heuristic fallback appears if the model path throws. |
| UI shows **Review cancelled** unexpectedly | Network drop, proxy idle timeout, or tab background throttling. Shorten chunk size (**`OLLAMA_CHUNK_LINES`**) or increase proxy **`read_timeout`**. |

## Restarts

- After **`.env`** changes, restart the Node process.
- After **Ollama model** pull, no API restart required unless you change `OLLAMA_MODEL` in `.env`.

## Security

See [SECURITY-AND-PRIVACY.md](./SECURITY-AND-PRIVACY.md). For untrusted networks, set **`ALLOWED_ORIGINS`**, keep rate limits enabled, and put the API behind auth or a private network.

## Optional smoke script

With the server already listening:

```bash
npm run smoke
```

Set **`RUN_OLLAMA_TESTS=1`** to also **`POST /api/analyze`** (requires a working Ollama and pulled model). Override base URL with **`SMOKE_BASE_URL`** (e.g. `https://api.example.com`).
