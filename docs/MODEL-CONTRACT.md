# Model contract (Ollama / editor path)

This document describes the **prompt and JSON contract** implemented in `server/editor-llm.mjs`. Change it in code and here together.

## Endpoints used

- **Chat:** `POST {OLLAMA_BASE_URL}/v1/chat/completions` (OpenAI-compatible).
- **Health probe (not used for generation):** `GET {OLLAMA_BASE_URL}/api/tags`.

## Messages

1. **System:** Target POV definition (from `POV_DESCRIPTIONS`), global line-number rules, required JSON schema, one **example** JSON object, optional **writer guidelines** (`povGuidelines`, max 8000 chars server-side).
2. **User:** `Desired POV key:` + numbered lines as `LINE_NUMBER|JSON.stringify(lineText)` so quotes and newlines in prose are unambiguous.

Line numbers are **global** (1-based, document-wide) in every chunk.

## Expected model output

- A single JSON **object** (no markdown fences).
- Fields:
  - **`summary`**: string, 2–4 sentences for the current chunk (combined in multi-chunk runs).
  - **`lines`**: array of objects, **one per input line**, same order, each with:
    - **`line`**: number (must match the global line index for that row).
    - **`status`**: `"ok"` | `"issue"` | `"suggestion"`.
    - **`notes`**: string (may be empty).
    - **`suggested`**: string (single-line rewrite) or `null`.

## Server behavior

| Step | Behavior |
|------|----------|
| Parse | `parseEditorJson` extracts JSON; greedy `{…}` salvage on failure. |
| Normalize | Unknown `status` → `ok`; missing `notes` → `"—"`. |
| Validate | Merged rows are checked with **Zod** (`server/response-schema.mjs`) for shape before returning. |
| Strict prompt | System message includes `STRICT OUTPUT RULES` (no fences, valid JSON only). |
| Repair | On parse failure, a second completion asks the model to emit **only** valid JSON with the same schema. |
| Chunking | Documents with more lines than `OLLAMA_CHUNK_LINES` are processed in sequential chunks; summaries are concatenated with section headers. |
| Progress | `POST /api/analyze/stream` emits `progress` events between chunks; client abort cancels in-flight Ollama requests. |

## Versioning

If you change the JSON shape, treat it as an **API contract** change: bump or version the route, update [API.md](./API.md), `src/App.tsx` parsing, and [CHANGELOG.md](./CHANGELOG.md).
