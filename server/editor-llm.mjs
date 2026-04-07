import { assertValidEditorRows } from './response-schema.mjs';

export const POV_DESCRIPTIONS = {
  first: 'First person: narrator uses I/me/my/we/us; interior access only to the narrator; no unexplained knowledge of others’ private thoughts unless framed as inference.',
  second: 'Second person: addresses the reader or a “you” as the protagonist; consistent “you/your”; avoid drifting into third person for the same focal character.',
  third_limited:
    'Third person limited: he/she/they for the focal character; stay inside one viewpoint per scene; no head-hopping; no omniscient asides.',
  third_omniscient:
    'Third person omniscient: narrator may know multiple minds and future/past; tone may be editorial; still avoid accidental inconsistent knowledge.',
  third_objective:
    'Third person objective: only observable actions and dialogue; no interior thoughts unless spoken; camera-like narration.',
};

const JSON_EXAMPLE = `Example of valid output shape (your line numbers and content will differ):
{"summary":"Most lines stay in close third on the hero; two lines slip into omniscient diction.","lines":[{"line":1,"status":"ok","notes":"","suggested":null},{"line":2,"status":"issue","notes":"Head-hop: we cannot know the clerk's private thought in this POV.","suggested":null},{"line":3,"status":"suggestion","notes":"Consider anchoring perception through the POV character.","suggested":"She saw him glance away."}]}`;

const STRICT_JSON_RULES = `
STRICT OUTPUT RULES (machine parsing):
- Emit a single JSON object only. No markdown fences, no backticks, no text before or after the JSON.
- Use double quotes for all JSON keys and string values. Escape internal double quotes in strings.
- "lines" must contain one entry per input line, in order, with matching "line" numbers.
- "status" must be exactly "ok", "issue", or "suggestion" (lowercase).
- "suggested" is null or a string (one line of prose only).`;

/**
 * @param {string} desiredPov
 * @param {string[]} chunkLines
 * @param {number} globalStartIndex 0-based index of first line in full document
 * @param {string} [customBrief]
 */
export function buildEditorPrompt(desiredPov, chunkLines, globalStartIndex, customBrief) {
  const povGuide = POV_DESCRIPTIONS[desiredPov] ?? POV_DESCRIPTIONS.third_limited;
  const numbered = chunkLines.map((t, i) => `${globalStartIndex + i + 1}|${JSON.stringify(t)}`).join('\n');

  let system = `You are a fiction editor. The writer's target point of view is: ${povGuide}

You receive numbered lines as: LINE_NUMBER|JSON_STRING where the string is the exact line text. Line numbers are GLOBAL (document-wide), not reset per chunk.

Return ONLY valid JSON (no markdown code fences, no commentary before or after) with this exact structure:
{
  "summary": "2-4 sentences on overall POV adherence for THESE lines only.",
  "lines": [
    {
      "line": <number>,
      "status": "ok" | "issue" | "suggestion",
      "notes": "Brief editorial note; use empty string if nothing to say.",
      "suggested": null or a concrete rewrite of ONLY that single line
    }
  ]
}

Rules:
- Output one object in "lines" per input line, same global line numbers, same order as input.
- "ok" = fits target POV; "issue" = clear violation; "suggestion" = optional polish for POV/voice.
- Blank input lines: status "ok", notes like "break/spacing".
- "suggested" must be null unless you give one-line rewrite.

${JSON_EXAMPLE}
${STRICT_JSON_RULES}`;

  if (customBrief?.trim()) {
    system += `\n\nAdditional writer / house guidelines (follow strictly):\n${customBrief.trim()}`;
  }

  const user = `Desired POV key: ${desiredPov}\n\nLines:\n${numbered}`;
  return { system, user };
}

/**
 * @param {unknown} row
 */
function normalizeRow(row) {
  if (!row || typeof row !== 'object') return null;
  const line = Number(row.line);
  if (!Number.isFinite(line) || line < 1) return null;
  const status = row.status === 'issue' || row.status === 'suggestion' ? row.status : 'ok';
  const notes = typeof row.notes === 'string' ? row.notes.trim() : '';
  let suggested = row.suggested;
  if (suggested !== null && suggested !== undefined && typeof suggested !== 'string') suggested = null;
  if (typeof suggested === 'string' && !suggested.trim()) suggested = null;
  return { line, status, notes, suggested };
}

/**
 * @param {AbortSignal} a
 * @param {AbortSignal} b
 */
function mergeAbortSignals(a, b) {
  const c = new AbortController();
  const forward = () => {
    try {
      c.abort();
    } catch {
      /* ignore */
    }
  };
  if (a.aborted || b.aborted) {
    forward();
    return c.signal;
  }
  a.addEventListener('abort', forward);
  b.addEventListener('abort', forward);
  return c.signal;
}

/**
 * @param {string | undefined} raw
 * @param {string[]} chunkLines
 * @param {number} globalStartIndex
 */
export function parseEditorJson(raw, chunkLines, globalStartIndex) {
  if (!raw || typeof raw !== 'string') throw new Error('Empty model response');

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('Model did not return parseable JSON');
    parsed = JSON.parse(m[0]);
  }

  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON root');

  const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
  const incoming = Array.isArray(parsed.lines) ? parsed.lines : [];
  const byLine = new Map();
  for (const item of incoming) {
    const norm = normalizeRow(item);
    if (norm) byLine.set(norm.line, norm);
  }

  const merged = chunkLines.map((original, i) => {
    const n = globalStartIndex + i + 1;
    const row = byLine.get(n) ?? {};
    const norm = normalizeRow({ line: n, ...row }) ?? {
      line: n,
      status: 'ok',
      notes: '—',
      suggested: null,
    };
    return {
      line: n,
      original,
      status: norm.status,
      notes: norm.notes || '—',
      suggested: norm.suggested,
    };
  });

  assertValidEditorRows(merged);

  return { summary, lines: merged };
}

/**
 * @param {unknown} err
 * @param {string} [bodySnippet]
 */
export function classifyOllamaError(err, bodySnippet) {
  const name = err && typeof err === 'object' && 'name' in err ? String(err.name) : '';
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const fromErr =
    err && typeof err === 'object' && 'bodyText' in err && typeof err.bodyText === 'string' ? err.bodyText : '';
  const body = bodySnippet ?? fromErr;

  if (name === 'AbortError' || /aborted|timeout/i.test(msg)) {
    return { code: 'timeout', message: 'The model timed out or the request was cancelled.' };
  }
  if (/ECONNREFUSED|fetch failed|network/i.test(msg)) {
    return { code: 'connection_refused', message: 'Cannot reach Ollama. Start the Ollama app and confirm OLLAMA_BASE_URL.' };
  }
  if (/404/.test(msg) && /model/i.test(body)) {
    return { code: 'model_not_found', message: 'Model not found. Run ollama pull with the name in OLLAMA_MODEL.' };
  }
  if (/404/.test(msg)) {
    return { code: 'http_404', message: 'Ollama returned 404. Check OLLAMA_BASE_URL and that the OpenAI-compatible API is enabled.' };
  }

  try {
    const j = JSON.parse(body);
    const em = j?.error?.message ?? j?.message;
    if (typeof em === 'string' && /model.*not found|unknown model/i.test(em)) {
      return { code: 'model_not_found', message: `Model error: ${em}` };
    }
  } catch {
    /* ignore */
  }

  return { code: 'request_failed', message: msg.slice(0, 280) || 'Ollama request failed.' };
}

function finiteOr(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function ollamaConfig() {
  const base = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
  const model = process.env.OLLAMA_MODEL || 'llama3.2';
  const timeoutMs = Math.max(5_000, finiteOr(process.env.OLLAMA_TIMEOUT_MS, 300_000));
  const rawChunk = finiteOr(process.env.OLLAMA_CHUNK_LINES, 100);
  const chunkLines = Math.max(20, Math.min(200, rawChunk));
  return { base, model, timeoutMs, chunkLines };
}

/** @returns {{ chunkLines: number, model: string, timeoutMs: number }} */
export function getOllamaPublicConfig() {
  const c = ollamaConfig();
  return { chunkLines: c.chunkLines, model: c.model, timeoutMs: c.timeoutMs };
}

/**
 * @param {{ system: string, user: string, signal?: AbortSignal }} args
 */
export async function ollamaChat({ system, user, signal: userSignal }) {
  const { base, model, timeoutMs } = ollamaConfig();

  const timeoutSig = AbortSignal.timeout(timeoutMs);
  const signal = userSignal ? mergeAbortSignals(timeoutSig, userSignal) : timeoutSig;

  const payload = {
    model,
    temperature: 0.2,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
  };
  if (process.env.OLLAMA_JSON_OBJECT === '1' || process.env.OLLAMA_JSON_OBJECT === 'true') {
    payload.response_format = { type: 'json_object' };
  }

  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify(payload),
  });

  const bodyText = await res.text();
  if (!res.ok) {
    const httpErr = new Error(`Ollama HTTP ${res.status}`);
    httpErr.bodyText = bodyText;
    throw httpErr;
  }

  let data;
  try {
    data = JSON.parse(bodyText);
  } catch {
    throw new Error('Invalid JSON from Ollama');
  }

  const raw = data.choices?.[0]?.message?.content;
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * @param {string} broken
 * @param {AbortSignal} [signal]
 */
export async function ollamaRepairJson(broken, signal) {
  const system = `You fix malformed JSON. Return ONLY one valid JSON object, no markdown. The object must have "summary" (string) and "lines" (array of {line, status, notes, suggested}). Preserve all line entries if present.`;
  const user = `Fix this into valid JSON:\n\n${broken.slice(0, 120_000)}`;

  return ollamaChat({
    system,
    user: `${user}\n\n(If truncated, close brackets and arrays validly.)`,
    signal,
  });
}

/**
 * @param {string[]} lines
 * @param {string} desiredPov
 * @param {string} [customBrief]
 * @param {{ signal?: AbortSignal, onProgress?: (p: { chunk: number, total: number }) => void }} [opts]
 */
export async function ollamaAnalyzeDocument(lines, desiredPov, customBrief, opts = {}) {
  const { signal, onProgress } = opts;
  const { chunkLines } = ollamaConfig();
  const totalChunks = Math.max(1, Math.ceil(lines.length / chunkLines));

  const report = (chunk) => {
    if (onProgress) onProgress({ chunk, total: totalChunks });
  };

  if (lines.length <= chunkLines) {
    report(1);
    const { system, user } = buildEditorPrompt(desiredPov, lines, 0, customBrief);
    const raw = await ollamaChat({ system, user, signal });
    try {
      return { ...parseEditorJson(raw, lines, 0), mode: 'ollama', chunkCount: 1 };
    } catch (firstErr) {
      let repaired;
      try {
        repaired = await ollamaRepairJson(raw || '{}', signal);
      } catch {
        throw firstErr;
      }
      try {
        return { ...parseEditorJson(repaired, lines, 0), mode: 'ollama', chunkCount: 1 };
      } catch {
        throw firstErr;
      }
    }
  }

  const summaries = [];
  const allMerged = [];
  let chunkCount = 0;

  for (let start = 0; start < lines.length; start += chunkLines) {
    if (signal?.aborted) {
      const e = new Error('Aborted');
      e.name = 'AbortError';
      throw e;
    }
    chunkCount += 1;
    report(chunkCount);

    const slice = lines.slice(start, start + chunkLines);
    const { system, user } = buildEditorPrompt(desiredPov, slice, start, customBrief);
    const raw = await ollamaChat({ system, user, signal });
    let parsed;
    try {
      parsed = parseEditorJson(raw, slice, start);
    } catch (parseErr) {
      let repaired;
      try {
        repaired = await ollamaRepairJson(raw, signal);
      } catch {
        const wrap = new Error(`Chunk starting line ${start + 1}: ${parseErr instanceof Error ? parseErr.message : 'parse failed'}`);
        wrap.cause = parseErr;
        throw wrap;
      }
      try {
        parsed = parseEditorJson(repaired, slice, start);
      } catch {
        const wrap = new Error(`Chunk starting line ${start + 1}: invalid JSON after repair.`);
        wrap.cause = parseErr;
        throw wrap;
      }
    }
    summaries.push(parsed.summary || `(Lines ${start + 1}–${start + slice.length})`);
    allMerged.push(...parsed.lines);
  }

  const summary =
    summaries.length === 1
      ? summaries[0]
      : `Reviewed in ${summaries.length} sections.\n\n${summaries.map((s, i) => `**Section ${i + 1}:** ${s}`).join('\n\n')}`;

  return {
    summary,
    lines: allMerged,
    mode: 'ollama',
    chunkCount,
  };
}
