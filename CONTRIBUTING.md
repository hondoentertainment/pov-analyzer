# Contributing to POV Analyzer

Thank you for helping improve POV Analyzer.

## Before you start

- Read [docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md) and [AGENTS.md](./AGENTS.md) if you use AI assistants.
- **Doc routing:** [docs/TASK-INDEX.md](./docs/TASK-INDEX.md) · **Testing:** [docs/TESTING.md](./docs/TESTING.md)
- For user-facing behavior, check [docs/USER-GUIDE.md](./docs/USER-GUIDE.md).

## Workflow

1. **Branch** from `main` (or your default branch).
2. **Implement** with focused diffs; match existing code style.
3. **Test:** `npm test` and `npm run build`.
4. **Document:** Update `docs/API.md` / `docs/ENVIRONMENT.md` / `docs/USER-GUIDE.md` when behavior or configuration changes.
5. **PR:** Describe what changed and why in full sentences. Link issues if applicable.

## AI-assisted contribution

When using Cursor or similar tools, assign a role from [docs/agents/README.md](./docs/agents/README.md) so changes stay scoped (Backend, Frontend, QA, Docs, DevOps, Security). Use [docs/AGENT-PLAYBOOK.md](./docs/AGENT-PLAYBOOK.md) for safe parallel work. Optional **read-only Audit** pass before merge for large changes.

## Code of conduct

Be respectful in issues and pull requests. Assume good intent.
