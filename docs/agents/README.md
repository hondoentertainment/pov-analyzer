# Agent roster

Briefs for **specialized** AI or human roles on POV Analyzer. Use with [AGENT-PLAYBOOK.md](../AGENT-PLAYBOOK.md) and root [AGENTS.md](../../AGENTS.md). **Task routing:** [TASK-INDEX.md](../TASK-INDEX.md).

| Agent | File | Owns (primary) |
|-------|------|----------------|
| Orchestrator | [ORCHESTRATOR.md](./ORCHESTRATOR.md) | Task breakdown, conflict avoidance, merge order |
| Backend / LLM | [BACKEND-LLM.md](./BACKEND-LLM.md) | `server/*.mjs`, Ollama, API + model contract |
| Frontend / UX | [FRONTEND-UX.md](./FRONTEND-UX.md) | `src/*`, Vite, accessibility |
| QA / Vitest | [QA-VITEST.md](./QA-VITEST.md) | `server/*.test.mjs`, `scripts/smoke-api.mjs`, CI test expectations |
| Documentation | [DOCS.md](./DOCS.md) | `docs/`, `README.md`, `AGENTS.md`, `.env.example` |
| DevOps / CI | [DEVOPS.md](./DEVOPS.md) | `.github/workflows`, `package.json` scripts, deploy docs |
| Security & privacy | [SECURITY.md](./SECURITY.md) | Data flow, CORS, logging, dependency review |
| Read-only audit | [AUDIT.md](./AUDIT.md) | Pre-merge review **without** applying edits |

## Invocation examples (natural language)

- “Act as **Orchestrator**: split this into Backend vs Frontend tasks with file ownership.”
- “As **Backend LLM**, add rate limiting to `POST /api/analyze` and document in `docs/API.md`.”
- “As **Frontend UX**, add keyboard shortcuts for filters; keep `apiUrl()` for all fetches.”
- “As **QA Vitest**, add heuristic cases for third-person omniscient edge cases.”
- “As **DevOps**, add a Node version matrix to CI.”
- “As **Security**, review this PR for accidental outbound calls or PII in logs.”
- “As **Audit (read-only)**, scan `editor-llm.mjs` and `App.tsx` for NaN env edge cases.”
- “As **Docs**, sync `ENVIRONMENT.md` with the latest `.env.example`.”

## Machine-readable list

See [`.agents/manifest.json`](../../.agents/manifest.json) for `id` → `path` → `primary_paths`.
