# Documentation style

## Principles

- **One source of truth** for env vars: [ENVIRONMENT.md](./ENVIRONMENT.md) (root README keeps a short table only).
- **Link** instead of copying long tables across pages; update all linked references when values change.
- **Audience** at top of each doc or in [docs/README.md](./README.md) index.

## When you change code

| Change | Update |
|--------|--------|
| Request/response JSON | [API.md](./API.md), client types/parsing, [MODEL-CONTRACT.md](./MODEL-CONTRACT.md) if prompt/output shape changes |
| Env or limits | [ENVIRONMENT.md](./ENVIRONMENT.md), [`.env.example`](../.env.example) |
| User-visible behavior | [USER-GUIDE.md](./USER-GUIDE.md) |
| Deploy / scripts | [DEPLOYMENT.md](./DEPLOYMENT.md), root [README.md](../README.md) |
| New doc page | [docs/README.md](./README.md), [TASK-INDEX.md](./TASK-INDEX.md) |
| Agent roles | [AGENTS.md](../AGENTS.md), [docs/agents/README.md](./agents/README.md), [`.agents/manifest.json`](../.agents/manifest.json) |
| New ADR | [docs/adr/README.md](./adr/README.md) — next sequential number |

## Formatting

- Use **tables** for reference material.
- Use **relative links** within `docs/`.
- Prefer ** fenced code blocks** with language tags for commands and JSON.
