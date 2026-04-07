# Vercel (static SPA only)

Vercel hosts **static files** from your build output. It does **not** run this project’s **Express** server or **Ollama**.

## Supported pattern

1. Deploy **only** the Vite **`dist/`** output (build command: `npm run build`, output directory: **`dist`**).
2. Set **`VITE_API_BASE_URL`** in the Vercel project to your **real API origin** (e.g. `https://api.yourdomain.com`) **before** building, so the SPA calls that host for `/api/*`.
3. Run the API (+ Ollama) on infrastructure you control (VPS, Fly.io, home server, Docker). Configure **`ALLOWED_ORIGINS`** on the API to include your Vercel preview/production URL.

## Limitations

- **No Ollama in Vercel:** inference stays on whatever machine runs Ollama behind your API.
- **Manuscript privacy:** if `VITE_API_BASE_URL` is a public HTTPS API, traffic leaves the browser to that API—design network access and auth accordingly.
- Root **`vercel.json`** in this repo adds a SPA **fallback** to `index.html` for client-side routes (if you add any later).

## Build settings (summary)

| Setting | Value |
|---------|--------|
| Install | `npm ci` |
| Build | `npm run build` |
| Output | `dist` |
| Env (build) | `VITE_API_BASE_URL` = your API origin (no trailing slash) |
