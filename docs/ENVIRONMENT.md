# Environment variables

The API loads a **`.env`** file from the **project root** (via `dotenv` in `server/index.mjs`). Restart the server after changes.

## Ollama

| Variable | Default | Description |
|----------|---------|-------------|
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Base URL (no trailing slash required) |
| `OLLAMA_MODEL` | `llama3.2` | Model tag (`ollama list`, `ollama pull …`) |
| `OLLAMA_TIMEOUT_MS` | `300000` | Per-request timeout in ms (minimum clamped to 5000 in code) |
| `OLLAMA_CHUNK_LINES` | `100` | Lines per chunk for long docs (clamped between **20** and **200**) |
| `OLLAMA_JSON_OBJECT` | unset | Set to `1` or `true` to send OpenAI-style **`response_format: { type: 'json_object' }`** on chat completions (Ollama ≥ recent versions). **Off by default**; enable only if your model supports it—otherwise completions may fail or ignore the flag. |

## Server listen and static UI

Loaded from **`server/config.mjs`** (via `loadConfig()` in `server/app.mjs` / `server/index.mjs`).

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8787` | HTTP port (clamped 1–65535) |
| `SERVE_STATIC` | unset | Set to `1` or `true` to serve `dist/` and SPA fallback alongside `/api` (see [DEPLOYMENT.md](./DEPLOYMENT.md)) |
| `NODE_ENV` | `development` | When `production`, enables **Helmet** security headers (CSP disabled for SPA), JSON log lines, and generic API error messages |
| `TRUST_PROXY` | unset | Set to `1` or `true` so Express honors `X-Forwarded-*` from one proxy hop (reverse proxy / load balancer). See [REVERSE-PROXY.md](./REVERSE-PROXY.md) for TLS-terminated examples |
| `ALLOWED_ORIGINS` | unset | Comma-separated CORS origins. If empty, CORS allows any origin (`origin: true`). Set explicit origins for internet-facing deploys (typically your public HTTPS origin when behind a reverse proxy; [REVERSE-PROXY.md](./REVERSE-PROXY.md)) |
| `JSON_BODY_LIMIT` | `12mb` | Max JSON body size for analyze routes (Express `express.json` limit) |
| `UPLOAD_MAX_BYTES` | `12582912` (12 MiB) | Max upload size in bytes (clamped 1_000_000 … 50_000_000) |
| `SERVER_LOG_SILENT` | unset | Set to `1` to disable `server/logger.mjs` output (e.g. noisy tests). Do not use in production. |

### Rate limiting

Per-route limits use a shared window (defaults below). **`DISABLE_RATE_LIMIT=1`** turns limits off (e.g. load tests). **Vitest** sets `VITEST=true`, which also skips limits in code.

| Variable | Default | Description |
|----------|---------|-------------|
| `RATE_LIMIT_WINDOW_MS` | `900000` (15 min) | Sliding window length in ms |
| `RATE_LIMIT_ANALYZE_MAX` | `120` | Max analyze requests (sync + stream share this limit) per window per client |
| `RATE_LIMIT_UPLOAD_MAX` | `200` | Max uploads per window per client |
| `RATE_LIMIT_HEALTH_MAX` | `300` | Max health checks per window per client |
| `DISABLE_RATE_LIMIT` | unset | Set to `1` to disable all API rate limiters |

`npm start` runs `cross-env SERVE_STATIC=1 node server/index.mjs`.

## Frontend build (split deploy)

At **build time**, Vite embeds:

| Variable | Description |
|----------|-------------|
| `VITE_API_BASE_URL` | Optional absolute origin for API calls (no trailing slash), e.g. `https://api.example.com`. If unset, the client uses relative paths `/api/...` (Vite dev proxy or same-origin static+API). |

Used by **`src/apiBase.ts`** (`apiUrl()`); **`src/App.tsx`** routes all `fetch` calls through it.

Example:

```bash
VITE_API_BASE_URL=https://api.example.com npm run build
```

## Document caps

Parsed with `envInt` in `server/index.mjs`: invalid values fall back to defaults.

| Variable | Default | Allowed clamp |
|----------|---------|----------------|
| `MAX_DOCUMENT_LINES` | `8000` | **100** … **50_000** |
| `MAX_DOCUMENT_CHARS` | `500000` | **10_000** … **2_000_000** |

## Example `.env`

```env
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2
OLLAMA_TIMEOUT_MS=600000
OLLAMA_CHUNK_LINES=80
MAX_DOCUMENT_LINES=12000
MAX_DOCUMENT_CHARS=800000
```

Copy from [`.env.example`](../.env.example) in the repo root.

## Frontend env

The UI reads **`VITE_API_BASE_URL`** at build time only (see above). Development with `npm run dev` typically leaves it unset and relies on the Vite proxy to port **8787**.
