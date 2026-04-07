# ADR 0002: Chunked review and JSON repair

## Status

Accepted

## Context

Long manuscripts exceed practical context windows; smaller models often emit malformed JSON.

## Decision

- Split line arrays into chunks of `OLLAMA_CHUNK_LINES` (clamped 20–200) with **global** line numbers preserved in prompts and merged results.
- On parse failure, run a second model completion dedicated to **repairing JSON** to the same schema.

## Consequences

- Higher latency and token use on failure paths.
- Chunk boundaries may miss cross-chunk POV patterns; mitigated by sequential sections and overview text per chunk.
