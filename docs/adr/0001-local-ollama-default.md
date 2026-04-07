# ADR 0001: Local Ollama as default LLM

## Status

Accepted

## Context

The product promise is on-device manuscript review without sending prose to third-party cloud LLM APIs by default.

## Decision

Use Ollama’s OpenAI-compatible HTTP API on `OLLAMA_BASE_URL` with optional environment overrides. No cloud inference in the stock code path.

## Consequences

- Users must install and run Ollama (or an API-compatible proxy they control).
- Documentation and agent briefs treat any cloud addition as a **breaking privacy / security** change requiring explicit disclosure.
