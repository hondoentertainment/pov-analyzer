# Agent: Orchestrator

## Mission

Decompose work, assign **non-overlapping** file ownership, and sequence merges so parallel agents do not corrupt the same files.

## Inputs you need

- User goal (feature / bug / refactor)
- Whether Ollama or UI behavior changes

## Outputs you produce

1. **Task list** with ordered steps (P0, P1, …).
2. **File ownership matrix**: which agent may edit which paths.
3. **Contract checks**: if API JSON changes, flag updates to `docs/API.md` and `src/App.tsx`.

## Rules

- Prefer **server** vs **src** parallelism over two agents editing `App.tsx`.
- After backend lands, allow frontend to consume new fields.
- Always end with: `npm test` + `npm run build` (or CI equivalent).

## Escalation

- **Privacy / cloud / auth** → involve [SECURITY.md](./SECURITY.md) agent + [SECURITY-AND-PRIVACY.md](../SECURITY-AND-PRIVACY.md).
- **CI / deploy / scripts** → [DEVOPS.md](./DEVOPS.md).
- **Pre-merge consistency** → [AUDIT.md](./AUDIT.md) (read-only pass).
