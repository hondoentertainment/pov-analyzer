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
  return s
    .replace(/\u201e([\s\S]*?)\u201c/g, (m) => ' '.repeat(m.length))
    .replace(/\u201c([\s\S]*?)\u201d/g, (m) => ' '.repeat(m.length))
    .replace(/\u2018([\s\S]*?)\u2019/g, (m) => ' '.repeat(m.length))
    .replace(/«[^»]*»/g, (m) => ' '.repeat(m.length))
    .replace(/"([^"\\]|\\.)*"/g, (m) => ' '.repeat(m.length))
    .replace(/'([^'\\]|\\.)*'/g, (m) => ' '.repeat(m.length));
}

/**
 * @param {string[]} lines
 * @param {string} desiredPov
 * @param {{ ignoreDialogue?: boolean }} [options]
 */
export function heuristicAnalyze(lines, desiredPov, options = {}) {
  const ignoreDialogue = options.ignoreDialogue === true;
  const firstRe = /\b(I|me|my|mine|myself|we|us|our|ours|ourselves)\b/i;
  const secondRe = /\b(you|your|yours|yourself|yourselves)\b/i;
  const thirdRe = /\b(he|him|his|she|her|hers|they|them|their|theirs)\b/i;

  return lines.map((original, i) => {
    const line = i + 1;
    const trimmed = original.trim();
    if (!trimmed) {
      return { line, original, status: 'ok', notes: 'Blank line.', suggested: null };
    }

    const scan = ignoreDialogue ? stripQuotedForHeuristic(trimmed) : trimmed;
    const has1 = firstRe.test(scan);
    const has2 = secondRe.test(scan);
    const has3 = thirdRe.test(scan);

    let status = 'ok';
    const notes = [];

    if (desiredPov === 'first') {
      if (has3 && !has1) notes.push('Third-person pronouns without first-person anchor on this line—may break first-person POV.');
      if (has2) notes.push('Direct “you” can read as a POV shift unless intentional (e.g. rhetorical).');
    } else if (desiredPov === 'second') {
      if (has1) notes.push('First-person pronouns may conflict with a consistent second-person POV.');
      if (has3 && !has2) notes.push('Third-person on a line focused on the protagonist can weaken second-person consistency.');
    } else if (desiredPov === 'third_limited' || desiredPov === 'third_objective') {
      if (has1) notes.push('First-person suggests a narrator “I” or embedded thought—check it matches your limited/objective rules.');
      if (desiredPov === 'third_objective' && /\b(thought|felt|wondered|realized|knew)\b/i.test(trimmed)) {
        notes.push('Possible interior reporting; objective POV usually avoids unspoken mental states.');
      }
    } else if (desiredPov === 'third_omniscient') {
      if (has1) notes.push('First-person “I” implies a character-narrator; omniscient often uses third or a distinct narrative voice.');
    }

    if (notes.length) status = 'issue';
    const noteExtra = ignoreDialogue && notes.length ? ' (pronouns inside quoted dialogue were ignored.)' : '';
    return {
      line,
      original,
      status,
      notes: notes.length ? notes.join(' ') + noteExtra : 'No obvious pronoun/POV flags on this line.',
      suggested: null,
    };
  });
}
