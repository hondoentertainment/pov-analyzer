# HTTP API

Base URL in development: browser calls **`/api/*`** (Vite proxies to **`http://127.0.0.1:8787`**). Production split deploy: set **`VITE_API_BASE_URL`** at build time; see [ENVIRONMENT.md](./ENVIRONMENT.md).

**Model-side contract** (prompt + JSON shape for Ollama): [MODEL-CONTRACT.md](./MODEL-CONTRACT.md).

All JSON responses use `Content-Type: application/json` unless noted.

**Request tracing:** Every response includes **`X-Request-Id`**. Send your own `X-Request-Id` header to correlate logs across proxies.

**Rate limiting:** Analyze, upload, and health routes are rate-limited in production (see [ENVIRONMENT.md](./ENVIRONMENT.md)). When limited, responses use **HTTP 429** and may include **`RateLimit-*`** headers (`express-rate-limit`). Tests and local runs can set **`DISABLE_RATE_LIMIT=1`** or rely on Vitest’s `VITEST=true`.

---

## `GET /api/health`

**Purpose:** Liveness + Ollama reachability + configured limits + chunking hints.

**Response 200**

```json
{
  "ok": true,
  "version": "0.3.0",
  "ollama": {
    "up": true,
    "baseUrl": "http://127.0.0.1:11434",
    "model": "llama3.2",
    "chunkLines": 100,
    "timeoutMs": 300000
  },
  "limits": {
    "maxLines": 8000,
    "maxChars": 500000
  },
  "serveStatic": false
}
```

- `ollama.up`: `true` if `GET {baseUrl}/api/tags` succeeds within ~2.5s.
- `ollama.chunkLines` / `ollama.timeoutMs`: effective values after env clamping (same as `OLLAMA_CHUNK_LINES` / `OLLAMA_TIMEOUT_MS`).
- `version`: application version from root `package.json` (for deploy verification).
- `serveStatic`: `true` when the server was started with `SERVE_STATIC=1` / `true` and `dist/` exists (see [DEPLOYMENT.md](./DEPLOYMENT.md)).

---

## `POST /api/analyze`

**Purpose:** Run line-by-line POV review (Ollama + heuristic fallback) in **one JSON response**.

**Headers:** `Content-Type: application/json`  
**Body limit:** Configurable via **`JSON_BODY_LIMIT`** (default **12mb**); see [ENVIRONMENT.md](./ENVIRONMENT.md).

### Request body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `text` | string | yes | Full manuscript text |
| `desiredPov` | string | no | One of: `first`, `second`, `third_limited`, `third_omniscient`, `third_objective` (default `third_limited`) |
| `povGuidelines` | string | no | Extra house rules; truncated server-side to **8000** characters |
| `ignoreDialogueHeuristic` | boolean | no | If `true`, **heuristic fallback only** ignores pronouns inside straight `"` or `'` quoted spans. Does not change the Ollama prompt. |

### Success 200

Same shape as streaming `complete` event below (`summary`, `lines`, `mode`, `chunkCount`, optional `llmError` on heuristic fallback).

Known `llmError.code` values include: `timeout`, `connection_refused`, `model_not_found`, `http_404`, `parse_failed`, `request_failed`.

### Errors

| Status | When |
|--------|------|
| 400 | Missing/empty `text`, or over line/char limits |
| 500 | Unexpected server failure |

```json
{ "error": "message" }
```

---

## `POST /api/analyze/stream`

**Purpose:** Same review as `POST /api/analyze`, but progress via **Server-Sent Events** so clients can show chunk progress and **cancel** by aborting the request.

**Headers:** `Content-Type: application/json`  
**Response:** `Content-Type: text/event-stream; charset=utf-8`  
**Body:** Same JSON fields as `POST /api/analyze` (including `ignoreDialogueHeuristic`).

### Event frames

Each event is one line `data: ` + JSON object, followed by a blank line (`\n\n`).

| `type` | Meaning |
|--------|---------|
| `start` | `{ "type": "start", "totalChunks": number, "chunkLines": number }` |
| `progress` | `{ "type": "progress", "chunk": number, "total": number }` — chunk being processed (1-based). |
| `complete` | Final payload: same fields as successful `POST /api/analyze` JSON (`summary`, `lines`, `mode`, `chunkCount`, `llmError` if heuristic fallback). |
| `cancelled` | Client disconnected or fetch aborted; no `complete`. |
| `error` | `{ "type": "error", "error": "message" }` (validation / server). |

The SPA uses this endpoint by default.

---

## `POST /api/upload`

**Purpose:** Extract plain text from a small document.

**Headers:** `multipart/form-data` with field **`file`**.

**Limits:** Default **12 MB** per file; override with **`UPLOAD_MAX_BYTES`** (bytes).

### Supported extensions

- `.txt`, `.md` — UTF-8 text
- `.docx` — raw text via `mammoth`

### Success 200

```json
{
  "text": "extracted content",
  "filename": "original-name.docx"
}
```

### Errors

| Status | When |
|--------|--------|
| 400 | No file, wrong field name (must be **`file`**), file too large, multipart limits, or unsupported type |
| 500 | Extraction failure |

```json
{ "error": "message" }
```

---

## CORS

If **`ALLOWED_ORIGINS`** is unset, the API uses `cors({ origin: true })` (reflects request `Origin`). Set **`ALLOWED_ORIGINS`** to a comma-separated list for explicit allowlists (see [SECURITY-AND-PRIVACY.md](./SECURITY-AND-PRIVACY.md)).
