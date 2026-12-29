# Security and privacy

## Default threat model (local dev)

- **Manuscript text** is sent from the browser to **your local Express server** (`localhost` / LAN, depending on how you bind).
- The server forwards prompts to **Ollama** at `OLLAMA_BASE_URL` (default: same machine).
- **Browser mode** (no API reachable): text is checked in the tab and not sent anywhere.
- With stock configuration, **no cloud LLM** receives your text.

## What you should still assume

- **Process memory:** Plain text exists in Node and Ollama process memory during a request.
- **Logs:** Avoid logging full `text` or API bodies in production patches; current code logs errors, not full prompts.
- **Files:** The page reads them in the browser. Files sent to `/api/upload` by other clients are stored in memory only (Multer `memoryStorage`); not written to disk by default.

## Network exposure

- **CORS:** If **`ALLOWED_ORIGINS`** is unset, the server uses `origin: true` (reflects the request `Origin`). Fine for local or trusted LAN use. For public or multi-tenant exposure, set **`ALLOWED_ORIGINS`** to a comma-separated allowlist.
- **Rate limiting:** Analyze, upload, and health routes use **`express-rate-limit`** (tunable via **`RATE_LIMIT_*`**; see [ENVIRONMENT.md](./ENVIRONMENT.md)). This is not a substitute for authentication.
- **Headers:** In **`NODE_ENV=production`**, **Helmet** adds standard hardening headers; CSP is disabled so the bundled SPA can load scripts from its own origin.
- **Do not** expose the API to the untrusted public internet without **TLS termination**, **authenticated access** where required, and **network segmentation** appropriate to your threat model.

## Sensitive manuscripts

- Use **offline** or **air-gapped** machines if your policy requires it.
- Point `OLLAMA_BASE_URL` only at infrastructure you control.

## Dependencies

- Run `npm audit` periodically; this doc does not replace dependency review for production deployments.

## Related

- **Operations:** [OPERATIONS.md](./OPERATIONS.md)
- **AI-assisted reviews:** assign the [Security agent brief](./agents/SECURITY.md) for PRs that touch network, logging, or dependencies.
