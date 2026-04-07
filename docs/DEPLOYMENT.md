# Deployment

## Reference topologies

| Topology | What runs where | Typical use |
|----------|-----------------|-------------|
| **A — Single process** | `npm start` (or Docker **app** image): Express serves **`dist/`** + `/api` on one port; Ollama on same host or Docker network. | Local author machine, LAN, single VM. |
| **B — Split** | Static **`dist/`** on a CDN or static host; Express API on another origin (**no** `SERVE_STATIC`); browser uses **`VITE_API_BASE_URL`**. Ollama must be reachable **from the API host**, not from the static host. | Team internal tools, split scaling. **Do not** point the browser directly at a public Ollama instance for private manuscripts. |

See **[VERCEL-STATIC.md](./VERCEL-STATIC.md)** if you host only the SPA on Vercel (topology **B** subset). TLS + proxy examples: **[REVERSE-PROXY.md](./REVERSE-PROXY.md)**.

## Single-process (UI + API, recommended for local / LAN)

1. Build the client:

   ```bash
   npm run build
   ```

2. Start the API with static hosting:

   ```bash
   npm start
   ```

   This sets `SERVE_STATIC=1` and serves files from `dist/` on the same port as the API (default **8787**).

3. Open **http://127.0.0.1:8787** (or set `PORT`).

Requirements:

- `dist/` must exist (`npm run build` first).
- Ollama reachable at `OLLAMA_BASE_URL` with `OLLAMA_MODEL` pulled.

## Environment flags (server)

See **[ENVIRONMENT.md](./ENVIRONMENT.md)** for the full list (CORS **`ALLOWED_ORIGINS`**, **`TRUST_PROXY`**, body/upload limits, **`RATE_LIMIT_*`**, Ollama tuning).

| Variable | Values | Effect |
|----------|--------|--------|
| `SERVE_STATIC` | `1` or `true` | Serve `dist/` and SPA fallback for non-`/api` GETs |
| `PORT` | integer | Listen port (default `8787`, clamped 1–65535) |

## Split hosting (static CDN + API elsewhere)

1. Deploy the Express API (same `server/index.mjs` **without** `SERVE_STATIC`).
2. Build the SPA with an explicit API origin:

   ```bash
   VITE_API_BASE_URL=https://your-api.example.com npm run build
   ```

3. Host `dist/` on any static host. Browser requests go to `VITE_API_BASE_URL` for `/api/*`.

**CORS:** If **`ALLOWED_ORIGINS`** is unset, the API reflects the request `Origin` (`origin: true`). For public or multi-tenant exposure, set an explicit comma-separated allowlist ([SECURITY-AND-PRIVACY.md](./SECURITY-AND-PRIVACY.md)).

## Reverse proxy

### Reverse proxy (TLS)

When TLS terminates at **Caddy**, **nginx**, or another edge proxy, forward HTTP to the app on **127.0.0.1:8787**, set **`TRUST_PROXY=1`** and an explicit **`ALLOWED_ORIGINS`** for your public HTTPS URL. Copy-paste examples and environment notes are in **[REVERSE-PROXY.md](./REVERSE-PROXY.md)**.

### Routing `/api` and static assets

- Route `/api` to the Node upstream.
- Route everything else to static files **or** to Node with `SERVE_STATIC=1` (single upstream).

Example goal:

- `location /api/` → `proxy_pass http://127.0.0.1:8787;`
- `location /` → static root = `dist/` **or** proxy to Node if using `SERVE_STATIC`.

## Health check

`GET /api/health` returns JSON including **`version`** (from `package.json`), **`serveStatic`**, **`ollama`** (reachability + `chunkLines` / `timeoutMs`), and **`limits`**. Use it for load balancers and Docker **`HEALTHCHECK`** (see root `Dockerfile` and `docker-compose.yml`).

Responses include **`X-Request-Id`** for log correlation.

## Docker

From the repo root:

```bash
docker compose up --build
```

Open **http://127.0.0.1:8787**. Compose waits for **Ollama** to become healthy, then starts the **app** healthcheck. Pull a model on first use: `docker compose exec ollama ollama pull llama3.2` (see [PACKAGING.md](./PACKAGING.md)).

## Process managers

Use **systemd**, **PM2**, or **Docker** to restart on failure. Pass env vars via the manager’s config, not committed `.env` files on shared servers.
