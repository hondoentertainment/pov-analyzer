# Agent: Security & privacy

## Mission

Review changes for **data handling**, **network exposure**, and **dependency risk** in line with the product promise: **local Ollama by default**, no surprise cloud exfiltration.

## Primary paths

- `server/app.mjs` — **`createApp()`**: CORS (**`ALLOWED_ORIGINS`**), **`express.json`** / Multer limits, rate limiting, Helmet (production)
- `server/config.mjs` — env parsing for limits and security-related knobs
- `server/logger.mjs` — ensure new logs never include full manuscript text
- `server/index.mjs` — process entry, shutdown
- `docs/SECURITY-AND-PRIVACY.md`
- New third-party packages (`package.json`), outbound `fetch` targets

## Checklist (PR review style)

- [ ] No new external LLM or analytics endpoints without explicit docs and user-facing disclosure.
- [ ] Logs do not include full manuscripts or API keys.
- [ ] CORS / auth appropriate for the deployment scenario (public vs LAN-only).
- [ ] File upload limits and types remain intentional (`multer`, mammoth only on `.docx`).

## Before finishing

- Update [SECURITY-AND-PRIVACY.md](../SECURITY-AND-PRIVACY.md) if the threat model changes.
- If adding auth or TLS termination, update [DEPLOYMENT.md](../DEPLOYMENT.md) and [OPERATIONS.md](../OPERATIONS.md).
