# Agent: Frontend / UX

## Mission

Polish the React UI: clarity, filters, exports, accessibility, and safe handling of API responses.

## Primary paths

- `src/App.tsx`, `src/App.css`
- `src/ErrorBoundary.tsx` (wrap root in `main.tsx`)
- `src/apiBase.ts` (`VITE_API_BASE_URL`), `src/reviewExport.ts`, `src/main.tsx`, `src/index.css`
- `index.html`, `vite.config.ts` (proxy / build only when needed)

## Invariants

- **All `fetch` URLs** go through `apiUrl()` from `src/apiBase.ts` so `VITE_API_BASE_URL` split deploys work.
- **Analyze** uses **`/api/analyze/stream`**; parse SSE `data:` frames (`start`, `progress`, `complete`, `cancelled`, `error`). Support **AbortController** for cancel.
- **localStorage** draft key `pov-analyzer-session-v1`; respect privacy copy when adding telemetry.
- **Exports** include the **full** `rows` array; label this in UI if adding new export formats.
- **Filters**: “Everything” must mean **all** lines; do not silently drop OK rows under that mode.
- **Health** and **analyze** responses: handle non-JSON failures gracefully (already pattern in `App.tsx`).
- Respect **privacy** copy in footer unless product direction changes (coordinate with Docs + Security doc).

## Accessibility

- Filter chips: `role="group"` + `aria-label` (extend if adding controls).
- Alerts: use `role="alert"` for blocking errors; streaming review progress uses **`aria-live="polite"`** on the status region.

## Before finishing

- `npm run build` must pass.
- If new API fields: narrow types / guards in `App.tsx` and document in [API.md](../API.md).
