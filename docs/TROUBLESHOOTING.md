# Troubleshooting

## Streaming review: no progress or hangs (dev)

The UI uses **`POST /api/analyze/stream`**. Rarely, a proxy or dev tool buffers SSE. Try **`npm run build`** then **`npm start`** at **http://127.0.0.1:8787**, or call **`POST /api/analyze`** (single JSON) from automation.

## Banner: Ollama is not reachable

1. Start the **Ollama** desktop app or daemon.
2. Confirm `OLLAMA_BASE_URL` matches your install (default `http://127.0.0.1:11434`).
3. Run `ollama pull <model>` for the tag in `OLLAMA_MODEL`.
4. Refresh the browser.

## `llmError.code: connection_refused`

The API cannot open a TCP connection to Ollama. Firewall, wrong host/port, or Ollama not running.

## `llmError.code: timeout`

The model took longer than `OLLAMA_TIMEOUT_MS`. Mitigations:

- Increase `OLLAMA_TIMEOUT_MS` in `.env`.
- Reduce `OLLAMA_CHUNK_LINES` (smaller chunks per request).
- Use a smaller/faster model.

## `llmError.code: model_not_found` / HTTP errors from Ollama

- Run `ollama list` and align `OLLAMA_MODEL` with an installed tag.
- If using a remote Ollama, ensure the OpenAI-compatible endpoint is enabled and reachable.

## `llmError.code: parse_failed`

The model returned text that could not be parsed as the expected JSON.

- Try a model with stronger instruction-following.
- Lower `OLLAMA_CHUNK_LINES` so each response is smaller.
- Check server logs for the raw failure context.

## Upload fails or empty `.docx` text

- Confirm the file is a real **Office Open XML** `.docx` (not `.doc` renamed).
- Very large files may hit the 12 MB upload limit.

## “Too many lines” / “Text exceeds … characters”

Raise `MAX_DOCUMENT_LINES` / `MAX_DOCUMENT_CHARS` within the documented clamps in [ENVIRONMENT.md](./ENVIRONMENT.md), or split the manuscript.

## `EADDRINUSE` / port already in use (8787)

Another process (often a leftover `node server/index.mjs` from `npm run dev`) is bound to `PORT`. Stop it or set `PORT` to a free port, e.g. `PORT=8790 npm start`.

## Dev: API works but UI shows network error

- Ensure both processes from `npm run dev` are running.
- Confirm Vite proxy in `vite.config.ts` still targets port **8787**.

## Vitest failures

Run `npm test` from the repo root. If imports fail, run `npm install` again.
