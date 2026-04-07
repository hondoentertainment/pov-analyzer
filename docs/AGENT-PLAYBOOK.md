# Agent playbook (multi-agent workflows)

This project defines **specialized agent roles** under [docs/agents/](./agents/README.md), summarized in [AGENTS.md](../AGENTS.md). Use them in Cursor, Codex, or team chat.

## Decision tree (who goes first?)

```mermaid
flowchart TD
  A[New task] --> B{Touches API JSON or routes?}
  B -->|yes| C[Orchestrator plans contract updates]
  B -->|no| D{Touches server/editor-llm?}
  D -->|yes| E[Backend LLM agent]
  D -->|no| F{Touches src/App or UI?}
  F -->|yes| G[Frontend UX agent]
  F -->|no| H{CI / deploy / scripts only?}
  H -->|yes| I[DevOps agent]
  H -->|no| J[Docs or pick Orchestrator]

  C --> E
  E --> G
  G --> K[QA Vitest if heuristics changed]
  I --> L[Docs if user-facing]
  J --> L
  K --> M[Audit read-only optional]
  L --> M
```

## When to use multiple agents

| Situation | Suggested split |
|-----------|------------------|
| Feature touches API + UI | **Backend LLM** + **Frontend UX** (sequential merge or one PR with ordered commits) |
| Heuristic regression risk | **QA Vitest** first or immediately after `heuristic.mjs` changes |
| User-facing copy or behavior | **Docs** updates `USER-GUIDE.md` / README |
| Workflow, Node version, `npm start` | **DevOps** |
| CORS, logging, new deps, cloud hooks | **Security** |
| Large / ambiguous scope | **Orchestrator** writes task list + file ownership |
| Before merge of risky PR | **Audit (read-only)** on `editor-llm.mjs` + `App.tsx` + `API.md` |

## Workflow pattern

1. **Orchestrator** (or you) writes a short task list with **file ownership** to avoid merge conflicts.
2. Run **Backend** and **Frontend** in parallel only on **disjoint paths** (`server/*` vs `src/*`).
3. **QA** runs `npm test` and `npm run build`; fix failures before merge.
4. **Docs** updates API, env, user guide when behavior changes.
5. **DevOps** updates workflows when scripts or engines change.
6. **Security** reviews anything that adds network I/O, storage, or auth.

## Read-only audit agents

**Audit** role: no file edits—output a severity-ranked list. Complements **Security** (checklist-style) and automated tests.

## Cursor integration

- **Project rules:** `.cursor/rules/*.mdc` (always-on + globs).
- **AGENTS.md + manifest:** Human summary + JSON for tools.
- **TASK-INDEX:** Quick “which doc?” routing for humans and LLMs.

## Do not

- Spin parallel **write** agents on the same file without coordination.
- Change POV prompt / JSON contract without updating [MODEL-CONTRACT.md](./MODEL-CONTRACT.md), [API.md](./API.md), and client parsing.
