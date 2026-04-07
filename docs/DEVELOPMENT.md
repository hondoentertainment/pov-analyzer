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
| `npm test` | Vitest once (`server/heuristic.test.mjs`) |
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
2. `npm test`
3. `npm run build`

## Adding API fields

1. Update `server/index.mjs` (and `editor-llm.mjs` if response shape changes).
2. Update `docs/API.md` and TypeScript types / parsing in `src/App.tsx`.
3. If user-visible, update `docs/USER-GUIDE.md`.

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md).
