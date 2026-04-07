# Glossary

| Term | Meaning |
|------|---------|
| **POV** | Point of view: who narrates or whose perception filters the prose |
| **Heuristic mode** | Rule-based pass (pronouns, simple patterns) when Ollama is unavailable or errors |
| **Chunk** | Subset of lines sent in one Ollama request; long docs use many chunks |
| **Global line number** | 1-based index of a line in the full pasted/uploaded document (used in prompts and results) |
| **`llmError`** | JSON object on heuristic fallback: `{ code, message }` describing the model/transport failure |
| **`povGuidelines`** | Optional writer-supplied house rules appended to the editor system prompt |
| **Flagged** | Lines with status `issue` or `suggestion` |
| **Repair pass** | Second Ollama call that asks the model to fix malformed JSON from the first response |
