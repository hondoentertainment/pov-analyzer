import { heuristicAnalyze, heuristicSummary, splitLines } from '../server/heuristic.mjs';

/** Same defaults as the API (server/config.mjs), so a draft that fits there fits here. */
const MAX_LINES = 8000;
const MAX_CHARS = 500_000;
const MAX_FILE_BYTES = 12 * 1024 * 1024;

/** Runs the rule checks in the page. Returns the same shape as the API's `complete` event. */
export function reviewInBrowser(text: string, desiredPov: string, ignoreDialogue: boolean) {
  const lines = splitLines(text);
  if (text.length > MAX_CHARS) throw new Error(`Text exceeds ${MAX_CHARS.toLocaleString()} characters. Review it in parts.`);
  if (lines.length > MAX_LINES) throw new Error(`Too many lines (${lines.length}). The most is ${MAX_LINES}. Review it in parts.`);
  const rows = heuristicAnalyze(lines, desiredPov, { ignoreDialogue });
  return { summary: heuristicSummary(rows), lines: rows, mode: 'browser' };
}

/** Puts a changed line back into the draft. The rest of the text, line endings included, stays as it was. */
export function replaceLine(text: string, line: number, value: string): string {
  const parts = text.split(/(\r\n|\r|\n)/);
  const at = (line - 1) * 2;
  if (at < 0 || at >= parts.length) return text;
  parts[at] = value.replace(/\s*[\r\n]+\s*/g, ' ');
  return parts.join('');
}

/** Reads a draft without uploading it. The Word reader loads only when it is needed. */
export async function readDraft(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.size > MAX_FILE_BYTES) throw new Error('This file is over 12 MB.');
  if (name.endsWith('.txt') || name.endsWith('.md')) return file.text();
  if (!name.endsWith('.docx')) throw new Error('Supported: .txt, .md, .docx');
  const { default: mammoth } = await import('mammoth/mammoth.browser.js');
  try {
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return value;
  } catch {
    throw new Error('This .docx could not be read. Try saving it again, or paste the text.');
  }
}

/** Drifts out of close third on purpose: a first-person slip, a head-hop, and a slip in tense. */
export const SAMPLE_TEXT = `Mara waited until the last ferry had gone before she opened the letter.
Mara knew the handwriting. She had known it for eleven years.
"I told you not to come," Theo said from the end of the dock.
My hands were shaking, so she put them in her coat.
Theo wondered whether she had read as far as the second page.
The harbor lights went out one at a time.

***

Theo hoped she would call. He left the porch light on all night and went up to bed.
He knew the sound of that engine, and it never came.
In the morning the boat is gone and the rope is on the dock.`;
