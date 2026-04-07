# Electron shell (optional)

Minimal wrapper that opens the app in a desktop window. **Start the API + UI first** (`npm start` in the repo root after `npm run build`), then run Electron.

```bash
cd packaging/electron
npm install
npm start
```

By default the shell loads `http://127.0.0.1:8787`. Override:

```bash
set POV_URL=http://localhost:5173
npm start
```

For a self-contained installer, add `electron-builder` and icons in a follow-up change.
