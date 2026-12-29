/**
 * Rule-based POV checks. Plain JavaScript with no Node imports: the API uses it when Ollama
 * fails, and the page runs it directly when there is no API.
 */

/** @param {string} text */
export function splitLines(text) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return normalized.split('\n');
}

/**
 * Replace quoted segments with spaces so pronoun regex does not match dialogue.
 * Handles "..." and '...' with basic escape support.
 * @param {string} s
 */
export function stripQuotedForHeuristic(s) {
  const blank = (m) => ' '.repeat(m.length);
  return (
    s
      .replace(/\u201e([\s\S]*?)\u201c/g, blank)
      .replace(/\u201c([\s\S]*?)\u201d/g, blank)
      // A closing single quote is not followed by a letter; an apostrophe inside a word is.
      .replace(/\u2018([\s\S]*?)\u2019(?!\w)/g, blank)
      .replace(/«[^»]*»/g, blank)
      .replace(/"([^"\\]|\\.)*"/g, blank)
      .replace(/(?<!\w)'([^\\]|\\.)*?'(?!\w)/g, blank)
  );
}

const FIRST = /\b(I|me|my|mine|myself|we|us|our|ours|ourselves)\b/gi;
const SECOND = /\b(you|your|yours|yourself|yourselves)\b/gi;
const THIRD = /\b(he|him|his|himself|she|her|hers|herself|they|them|their|theirs|themselves)\b/gi;

const INTERIOR =
  'thought|felt|knew|wondered|reali[sz]ed|believed|hoped|feared|remembered|decided|wanted|wished|imagined|suspected|regretted|worried';
const INTERIOR_RE = new RegExp(`\\b(${INTERIOR})\\b`, 'gi');
/** Someone other than the narrator doing something only they could report, e.g. "Marcus had hoped". */
const MIND_RE = new RegExp(
  `\\b([A-Z][a-z]+|he|she|they)\\s+(?:(?:had|still|never|always|suddenly|only|\\w+ly)\\s+)?(${INTERIOR})\\b`,
  'g'
);
const PRONOUN = /^(he|she|they)$/i;
/** Capitalized words that can come before a verb but do not name one character. */
const NOT_A_NAME = new Set(
  'It We You What That This These Those There Then And But Or So Who Which Nobody Everyone Everybody Someone Somebody Anyone None All Both Most Some Others'.split(
    ' '
  )
);

/** @param {string} s @param {RegExp} re */
function found(s, re) {
  const words = [...s.matchAll(re)].map((m) => (/^i$/i.test(m[0]) ? 'I' : m[0].toLowerCase()));
  return [...new Set(words)];
}

/** @param {string[]} words */
const quoted = (words) => words.slice(0, 4).map((w) => `“${w}”`).join(', ');

/** @param {string} s */
function mindsIn(s) {
  return [...s.matchAll(MIND_RE)].map((m) => ({ who: m[1], verb: m[2] })).filter((m) => !NOT_A_NAME.has(m.who));
}

/**
 * @param {string[]} lines
 * @param {string} desiredPov
 * @param {{ ignoreDialogue?: boolean }} [options]
 */
export function heuristicAnalyze(lines, desiredPov, options = {}) {
  const ignoreDialogue = options.ignoreDialogue === true;
  const scans = lines.map((l) => (ignoreDialogue ? stripQuotedForHeuristic(l.trim()) : l.trim()));
  // A first-person story still has lines about other people, so those count only when no line has a narrator.
  const hasNarrator = scans.some((s) => found(s, FIRST).length > 0);
  // In limited third, the first named character whose thoughts we get is taken as the viewpoint.
  const viewpoint = scans.flatMap(mindsIn).find((m) => !PRONOUN.test(m.who))?.who;

  return lines.map((original, i) => {
    const line = i + 1;
    if (!original.trim()) {
      return { line, original, status: 'ok', notes: 'Blank line.', suggested: null };
    }

    const scan = scans[i];
    const first = found(scan, FIRST);
    const second = found(scan, SECOND);
    const third = found(scan, THIRD);
    const minds = mindsIn(scan);
    const issues = [];
    const hints = [];

    if (desiredPov === 'first') {
      if (third.length && !hasNarrator) {
        issues.push(`Third-person pronouns (${quoted(third)}) and no “I” or “we” anywhere in the text, so this does not read as first person.`);
      }
      if (second.length) issues.push(`Direct address (${quoted(second)}) can read as a POV shift unless intentional (e.g. rhetorical).`);
      if (minds.length) {
        hints.push(`“${minds[0].who} ${minds[0].verb}” reports another person’s inner state. A first-person narrator can only guess at it or infer it.`);
      }
    } else if (desiredPov === 'second') {
      if (first.length) issues.push(`First-person pronouns (${quoted(first)}) may conflict with a consistent second-person POV.`);
      if (third.length && !second.length) {
        hints.push(`Third-person pronouns (${quoted(third)}) with no “you”. Fine for another character, but a slip if this is the protagonist.`);
      }
    } else if (desiredPov.startsWith('third_')) {
      if (first.length) {
        issues.push(
          desiredPov === 'third_omniscient'
            ? `First-person words (${quoted(first)}) imply a character-narrator; omniscient often uses third or a distinct narrative voice.`
            : `First-person words (${quoted(first)}) suggest a narrator “I” or embedded thought. Check it matches your limited/objective rules.`
        );
      }
      if (second.length && !first.length) {
        hints.push(`Direct address (${quoted(second)}) speaks to the reader. Check that the narrator means to.`);
      }
      const interior = found(scan, INTERIOR_RE);
      if (desiredPov === 'third_objective' && interior.length) {
        issues.push(`Possible interior reporting (${quoted(interior)}); objective POV usually avoids unspoken mental states.`);
      }
      const other = minds.find((m) => !PRONOUN.test(m.who) && m.who !== viewpoint);
      if (desiredPov === 'third_limited' && other) {
        hints.push(`Possible head-hop: this gives ${other.who}’s inner state, but the text starts in ${viewpoint}’s. Limited third stays with one character per scene.`);
      }
    }

    const notes = [...issues, ...hints];
    const noteExtra = ignoreDialogue && notes.length ? ' (Words inside quoted dialogue were ignored.)' : '';
    return {
      line,
      original,
      status: issues.length ? 'issue' : hints.length ? 'suggestion' : 'ok',
      notes: notes.length ? notes.join(' ') + noteExtra : 'No obvious pronoun/POV flags on this line.',
      suggested: null,
    };
  });
}

/**
 * One plain sentence or two about a rule-based run.
 * @param {{ status: string, original: string }[]} rows
 */
export function heuristicSummary(rows) {
  const written = rows.filter((r) => r.original.trim()).length;
  const issues = rows.filter((r) => r.status === 'issue').length;
  const hints = rows.filter((r) => r.status === 'suggestion').length;
  const lines = (n) => `${n} ${n === 1 ? 'line' : 'lines'}`;
  const result = issues + hints
    ? `Checked ${lines(written)}: ${issues} likely ${issues === 1 ? 'issue' : 'issues'} and ${hints} worth a look.`
    : `Checked ${lines(written)} and found nothing to flag.`;
  return `${result} These are word-level rules, so they can miss a shift or flag a line that is fine in context.`;
}
