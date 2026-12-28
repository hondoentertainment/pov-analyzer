# Vercel (static SPA only)

Vercel hosts **static files** from your build output. It does **not** run this project’s **Express** server or **Ollama**.

## Without an API

The page works on its own. With no `VITE_API_BASE_URL` and no `/api`, it runs in **browser mode**: built-in rules check each line, files are read in the tab, and nothing is sent. House rules and suggested rewrites need the API and Ollama.

## With your own API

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

Root **`vercel.json`** sets **`framework`**, **`buildCommand`**, **`outputDirectory`**, and SPA **rewrites** so previews match production without extra dashboard clicks.

## First deploy checklist

1. Create a Vercel project from the Git repo (framework **Vite** is auto-detected; config file fills the rest).
2. If you run an API, add **`VITE_API_BASE_URL`** under **Environment Variables** for **Production** and **Preview**.
3. Trigger a deploy; open the preview URL and if you set an API, confirm **`/api/health`** requests go to the API host (browser devtools → Network).
4. On that API server, set **`ALLOWED_ORIGINS`** to include each Vercel hostname you use (preview URLs change unless you use a stable domain).
