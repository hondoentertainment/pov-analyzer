# Roadmap (ideas)

Not committed work—prioritize with issues/PRs.

- **Ollama integration:** optional streaming UI; structured output mode when models support it reliably.
- **Tests:** opt-in CI job with Ollama service + smoke `POST /api/analyze`.
- **Heuristics:** dialogue-aware pronoun detection to reduce false positives.
- **Packaging:** Tauri or Electron scaffold (see [PACKAGING.md](./PACKAGING.md)).
- **Auth / multi-user:** out of scope for default local app; document reverse-proxy auth patterns if added.
