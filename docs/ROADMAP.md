# Roadmap (ideas)

Not committed work—prioritize with issues/PRs.

- **Streaming UI:** richer in-app progress (tokens, per-section ETA) beyond section count + elapsed time.
- **Structured output:** broader use of **`OLLAMA_JSON_OBJECT`** / schema modes when Ollama + models stabilize.
- **Heuristics:** smarter dialogue detection (em dashes, nested quotes) and fewer edge-case false positives.
- **Tests:** more Playwright scenarios (upload, exports); optional load testing scripts.
- **Packaging:** Tauri shell (Electron stub exists under `packaging/electron/`).
- **Auth / multi-user:** out of scope in-app; edge auth patterns documented in [REVERSE-PROXY.md](./REVERSE-PROXY.md).

**Shipped recently:** Ollama integration workflow + SSE verify script, Vitest SSE parser tests, mocked stream e2e, Vite security bump, **`OLLAMA_JSON_OBJECT`**, guillemet + German quote stripping in heuristics.
