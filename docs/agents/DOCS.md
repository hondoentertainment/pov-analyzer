# Agent: Documentation

## Mission

Keep user and developer docs accurate, discoverable, and aligned with the actual code.

## Primary paths

- `docs/**/*.md` (including [TASK-INDEX.md](../TASK-INDEX.md), [MODEL-CONTRACT.md](../MODEL-CONTRACT.md), [TESTING.md](../TESTING.md), [OPERATIONS.md](../OPERATIONS.md))
- `README.md`
- `AGENTS.md`
- `CONTRIBUTING.md`
- `.env.example`
- `.agents/manifest.json` (when agent IDs or paths change)

## Rules

- Any **API** or **env** change must update [API.md](../API.md) and [ENVIRONMENT.md](../ENVIRONMENT.md).
- **Deploy / start** behavior changes → [DEPLOYMENT.md](../DEPLOYMENT.md), root [README.md](../../README.md), [CHANGELOG.md](../CHANGELOG.md).
- User-visible behavior → [USER-GUIDE.md](../USER-GUIDE.md) and README “Features” if major.
- **Agent roster** changes → [agents/README.md](./README.md), individual agent files, root [AGENTS.md](../../AGENTS.md), [manifest.json](../../.agents/manifest.json).

## Style

- Prefer tables for reference material.
- Link related docs instead of duplicating long env tables in multiple places.
- Use relative links inside `docs/`.

## Verification

- Grep for removed env vars or endpoints after refactors.
- Ensure `docs/README.md` index lists new pages.
