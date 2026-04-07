import { splitLines, heuristicAnalyze } from './heuristic.mjs';
import { classifyOllamaError } from './editor-llm.mjs';
import { log, getRequestLogMeta } from './logger.mjs';

/** @param {import('express').Request} req */
export function readAnalyzeBody(req) {
  const desiredPov = req.body?.desiredPov ?? 'third_limited';
  const text = typeof req.body?.text === 'string' ? req.body.text : '';
  const povGuidelines =
    typeof req.body?.povGuidelines === 'string' ? req.body.povGuidelines.slice(0, 8000) : '';
  const ignoreDialogueHeuristic = req.body?.ignoreDialogueHeuristic === true;
  return { desiredPov, text, povGuidelines, ignoreDialogueHeuristic };
}

/**
 * @param {string} text
 * @param {string[]} lines
 * @param {{ maxLines: number, maxChars: number }} limits
 */
export function validateAnalyzeInputs(text, lines, limits) {
  if (!text.trim()) {
    return { error: 'No text provided.' };
  }
  if (text.length > limits.maxChars) {
    return {
      error: `Text exceeds ${limits.maxChars} characters. Trim, split the document, or raise MAX_DOCUMENT_CHARS.`,
    };
  }
  if (lines.length > limits.maxLines) {
    return {
      error: `Too many lines (${lines.length}). Maximum is ${limits.maxLines} (adjust MAX_DOCUMENT_LINES if needed).`,
    };
  }
  return null;
}

/**
 * @param {import('express').Request} req
 */
export function heuristicFallback(lines, desiredPov, ignoreDialogueHeuristic, e, req) {
  log('error', 'ollama_analyze_failed', {
    ...getRequestLogMeta(req),
    errName: e instanceof Error ? e.name : 'unknown',
    errMessage: e instanceof Error ? e.message.slice(0, 500) : String(e).slice(0, 500),
  });

  const msg = e instanceof Error ? e.message : String(e ?? '');
  const isParse =
    /Chunk starting line|invalid JSON after repair|could not be parsed/i.test(msg) ||
    (e instanceof Error && e.cause instanceof Error && /parse|JSON/i.test(e.cause.message));
  const llmError = isParse
    ? { code: 'parse_failed', message: msg || 'Model output could not be parsed as JSON.' }
    : classifyOllamaError(e);
  const linesOut = heuristicAnalyze(lines, desiredPov, { ignoreDialogue: ignoreDialogueHeuristic });
  return {
    summary: isParse
      ? 'The model returned output that could not be parsed; showing rule-based highlights only. Try another model or shorten the chunk (OLLAMA_CHUNK_LINES).'
      : 'Ollama could not complete the review; showing rule-based highlights only. See the error detail below and server logs.',
    lines: linesOut,
    mode: 'heuristic',
    llmError,
    chunkCount: 0,
  };
}

export { splitLines };
