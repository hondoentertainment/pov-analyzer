# ADR 0003: SSE for analyze progress and cancellation

## Status

Accepted

## Context

Users need feedback during multi-chunk reviews and a way to abort long runs without killing the browser tab only.

## Decision

- Add `POST /api/analyze/stream` returning `text/event-stream` with `data: {JSON}` frames: `start`, `progress`, `complete`, `cancelled`, `error`.
- The UI uses `fetch` with `ReadableStream` parsing (not EventSource) so the request body can include full text.
- Client disconnect aborts an `AbortController` passed into Ollama `fetch` calls.

## Consequences

- `POST /api/analyze` remains for simple JSON clients; the SPA prefers the stream route.
- Proxies must not buffer SSE (`X-Accel-Buffering: no` hint for nginx).
