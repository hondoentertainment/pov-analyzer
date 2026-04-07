# Packaging and distribution

This repository ships a **developer workflow** (Vite + Express + Ollama). End-user installers are **not** generated here; below is a practical roadmap.

## Option A: Documented install (low effort)

Ship README + docs: install Node, Ollama, `npm install`, `npm run dev`. Best for technical users.

## Option B: Tauri (recommended for native shell)

- **UI:** `dist/` from `npm run build`.
- **Sidecar:** bundle or spawn `node server/index.mjs`, or reimplement minimal IPC to Ollama in Rust (larger effort).
- **Ollama:** either bundle a private build (licensing/size) or **require separate Ollama install** and detect `localhost:11434`.

Pros: small binaries, OS integrations. Cons: wiring Node + Ollama lifecycle.

## Option C: Electron

- Main process runs Express or spawns `node server/index.mjs`.
- `BrowserWindow` loads `dist/index.html` or `loadURL` to dev server in debug.

Pros: familiar stack. Cons: larger bundle; same Ollama bundling question as Tauri.

## Option D: Docker Compose (in-repo)

Root **`docker-compose.yml`** runs:

- **`app`** — image built from **`Dockerfile`** (`npm run build` + `node server/index.mjs` with `SERVE_STATIC=1`).
- **`ollama`** — `ollama/ollama` image; data in named volume.

After first up: `docker compose exec ollama ollama pull llama3.2` (or set `OLLAMA_MODEL`). On Linux, attach GPUs per [Ollama Docker docs](https://github.com/ollama/ollama/blob/main/docs/docker.md).

## Option E: Electron shell (minimal)

See **`packaging/electron/`**: run **`npm start`** in the repo (built UI + API), then `cd packaging/electron && npm install && npm start` for a desktop window pointing at `POV_URL`.

## Checklist before shipping

- [ ] Single origin or explicit API base URL for the SPA
- [ ] CORS locked down
- [ ] Environment defaults documented
- [ ] Update path for models documented
- [ ] Privacy statement aligned with actual data flow
