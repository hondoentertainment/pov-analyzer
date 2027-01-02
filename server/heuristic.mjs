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

/** A line that only marks a new scene or chapter: ***, #, ---, "Chapter Two", "## Part One". */
const BREAK_RE = /^\s*(?:(?:[*#~•⁂§]\s*){1,7}|[-–—_=]{2,}|#{1,6}\s+\S.*|(?:chapter|part|scene)\s+(?:\d+|[ivxlc]+|\w+)(?:\s*[:.–—-].*)?)\s*$/i;

/** @param {string} line */
export const isSceneBreak = (line) => BREAK_RE.test(line);

/**
 * Lines grouped by scene, as 0-based indexes. Breaks belong to no scene, and empty scenes are dropped.
 * @param {string[]} lines
 */
export function splitScenes(lines) {
  const scenes = [[]];
  lines.forEach((line, i) => {
    if (isSceneBreak(line)) scenes.push([]);
    else if (line.trim()) scenes[scenes.length - 1].push(i);
  });
  return scenes.filter((s) => s.length);
}

const PAST_RE = /\b(hoped|believed|decided|wanted|was|were|had|did|said|went|came|took|looked|turned|walked|stood|sat|knew|thought|felt|saw|heard|made|left|asked|told|ran|held|kept|began|opened|closed|waited|wondered|moved|pulled|put|got|gave|found|smiled|nodded|watched)\b/gi;
const PRESENT_RE = /\b(is|are|am|has|does|says|goes|comes|takes|looks|turns|walks|stands|sits|knows|thinks|feels|sees|hears|makes|leaves|asks|tells|runs|holds|keeps|begins|opens|closes|waits|wonders|moves|pulls|puts|gets|gives|finds|smiles|nods|watches)\b/gi;

/**
 * What each scene is doing: its person, its tense and whose thoughts it reports. Dialogue is left out.
 * @param {string[]} lines
 */
export function mapScenes(lines) {
  const scans = lines.map((l) => stripQuotedForHeuristic(l.trim()));
  return splitScenes(lines).map((indexes) => {
    const total = { past: 0, present: 0 };
    const minds = new Map();
    const marks = indexes.map((i) => {
      const s = scans[i];
      const n = (re) => [...s.matchAll(re)].length;
      const counts = { first: n(FIRST), second: n(SECOND), third: n(THIRD), past: n(PAST_RE), present: n(PRESENT_RE) };
      for (const key of Object.keys(total)) total[key] += counts[key];
      const names = mindsIn(s).map((m) => m.who).filter((who) => !PRONOUN.test(who));
      for (const who of names) minds.set(who, (minds.get(who) ?? 0) + 1);
      const person = counts.first ? 'first' : counts.second ? 'second' : counts.third || names.length ? 'third' : null;
      const tense = counts.past > counts.present ? 'past' : counts.present > counts.past ? 'present' : null;
      return { line: i + 1, person, tense, minds: names };
    });
    // One "my" in a page of "she" is a slip, so lines are counted. A first-person narrator still spends many lines on others.
    const using = (person) => marks.filter((m) => m.person === person).length;
    const [first, second, third] = [using('first'), using('second'), using('third')];
    const lead = first > third * 0.5 && first >= second ? 'first' : second > third ? 'second' : third ? 'third' : null;
    const sum = total.past + total.present;
    const tense = sum < 3 ? null : total.past >= sum * 0.65 ? 'past' : total.present >= sum * 0.65 ? 'present' : 'mixed';
    return {
      start: indexes[0] + 1,
      end: indexes[indexes.length - 1] + 1,
      person: lead,
      tense,
      minds: [...minds].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      lines: marks,
    };
  });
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
  // In limited third, the first named character whose thoughts a scene gives is taken as its viewpoint.
  const viewpoints = new Map();
  for (const scene of splitScenes(lines)) {
    const who = scene.flatMap((i) => mindsIn(scans[i])).find((m) => !PRONOUN.test(m.who))?.who;
    for (const i of scene) viewpoints.set(i, who);
  }

  return lines.map((original, i) => {
    const line = i + 1;
    if (!original.trim()) {
      return { line, original, status: 'ok', notes: 'Blank line.', suggested: null };
    }

    if (isSceneBreak(original)) {
      return { line, original, status: 'ok', notes: 'Scene break.', suggested: null };
    }

    const scan = scans[i];
    const viewpoint = viewpoints.get(i);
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
        hints.push(`Possible head-hop: this gives ${other.who}’s inner state, but this scene starts in ${viewpoint}’s. Limited third stays with one character per scene.`);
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
