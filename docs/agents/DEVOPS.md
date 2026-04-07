# Agent: DevOps / CI / deployment

## Mission

Keep **builds reproducible**, **CI green**, and **deployment paths** documented: Node version, workflows, `npm start`, split static/API, ports.

## Primary paths

- `.github/workflows/*.yml`
- `package.json` (`engines`, `scripts` — includes **`npm run smoke`**)
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`
- `docs/DEPLOYMENT.md`, `docs/OPERATIONS.md`, `docs/ENVIRONMENT.md`
- `server/index.mjs`, `server/app.mjs` (`PORT`, `SERVE_STATIC`, static + SPA fallback)

## Invariants

- Default CI must **not** require Ollama (heuristic tests + build only).
- `engines.node` in `package.json` must match features used (`fetch`, `AbortSignal.timeout` → Node 18+).

## Before finishing

- Run `npm test` and `npm run build` locally if workflow or scripts changed.
- Document new env vars in `docs/ENVIRONMENT.md` and `.env.example`.

## Escalation

Security-sensitive deploy changes → coordinate with [SECURITY.md](./SECURITY.md) agent and [SECURITY-AND-PRIVACY.md](../SECURITY-AND-PRIVACY.md).
