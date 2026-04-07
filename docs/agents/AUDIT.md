# Agent: Read-only audit (pre-merge)

## Mission

Perform a **non-writing** review focused on consistency, edge cases, and misleading UX—especially after parallel agent work.

## Scope (typical file set)

- `server/editor-llm.mjs` — chunk math, JSON repair, `finiteOr` / timeouts
- `server/index.mjs` — `envInt`, error classification, `povGuidelines` cap
- `src/App.tsx` — filter labels vs behavior, `apiUrl` usage, export note, error handling
- `docs/API.md` — matches live responses

## Output format

1. **Severity** (blocker / should-fix / nit) + short finding.
2. **File:line** if known, else file name.
3. No drive-by edits; hand off fixes to Backend / Frontend / Docs agents.

## When to run

- Before merging large features touching both `server/` and `src/`.
- After changing prompt or JSON contract.
