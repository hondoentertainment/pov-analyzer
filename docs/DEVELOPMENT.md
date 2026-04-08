# Development

## Prerequisites

- **Node.js** 18+ (uses `fetch`, `AbortSignal.timeout`)
- **npm** 9+
- **Ollama** installed and running for full reviews

## Install and run

```bash
npm install
npm run dev
```

- **Vite:** http://localhost:5173  
- **API:** http://127.0.0.1:8787  

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | `concurrently`: API + Vite dev server |
| `npm run build` | `tsc -b` + `vite build` → `dist/` |
| `npm start` | API + static UI from `dist/` (`SERVE_STATIC=1`; run `npm run build` first) |
| `npm run preview` | Preview Vite static build only (no Express API) |
| `npm test` | Vitest (`server/*.test.mjs`, `src/**/*.test.ts`) |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright (`e2e/`, starts `npm run build` + static server) |

## Code style

- **Server:** ES modules (`.mjs`), no TypeScript on the API layer today.
- **Client:** TypeScript + React 18, strict TS settings in `tsconfig.json`.
- Prefer **small, focused changes**; match existing formatting and naming.

## Testing

See **[TESTING.md](./TESTING.md)** for full detail.

- **Heuristic layer:** Golden-style tests in `server/heuristic.test.mjs`. Run `npm test` before PRs.
- **Ollama integration:** Not run in CI by default. Optional local smoke: start Ollama, run a tiny document through the UI or `curl` `POST /api/analyze`.

## CI

`.github/workflows/ci.yml` runs on `main` / `master` pushes and PRs:

1. `npm ci`
2. Non-blocking `npm audit --audit-level=moderate`
3. `npm test`
4. `npm run build`
5. Playwright **`npm run test:e2e`** (includes a **mocked SSE** review test)

**Ollama integration** (manual or weekly): **Actions → Ollama integration** — full stack + **`scripts/verify-sse.mjs`**.

## Releases (maintainers)

1. Bump **`package.json`** `version` and move **`docs/CHANGELOG.md`** `[Unreleased]` into a dated section.
2. Commit; tag: `git tag -a vX.Y.Z -m "vX.Y.Z"` and `git push origin vX.Y.Z`.
3. After push, confirm **CI** is green; optionally run **Ollama integration** once before announcing.
4. Do not commit **`*.tsbuildinfo`** (ignored); remove from git if it was ever tracked: `git rm --cached tsconfig.tsbuildinfo`.

## Adding API fields

1. Update `server/app.mjs` / handlers (and `editor-llm.mjs` if response shape changes).
2. Update `docs/API.md` and TypeScript types / parsing in `src/App.tsx`.
3. If user-visible, update `docs/USER-GUIDE.md`.

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md).
