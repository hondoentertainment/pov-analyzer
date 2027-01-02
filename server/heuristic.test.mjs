import { describe, it, expect } from 'vitest';
import { mapScenes, splitScenes, splitLines, heuristicAnalyze, heuristicSummary, stripQuotedForHeuristic } from './heuristic.mjs';

describe('splitLines', () => {
  it('normalizes CRLF and CR', () => {
    expect(splitLines('a\r\nb\rc')).toEqual(['a', 'b', 'c']);
  });
});

describe('heuristicAnalyze golden cases', () => {
  it('first person: third-only narration line is an issue', () => {
    const lines = splitLines('She walked in alone.');
    const r = heuristicAnalyze(lines, 'first');
    expect(r).toHaveLength(1);
    expect(r[0].status).toBe('issue');
    expect(r[0].notes).toMatch(/Third-person/);
  });

  it('first person: narrator plus third is ok', () => {
    const lines = splitLines('I watched her leave.');
    const r = heuristicAnalyze(lines, 'first');
    expect(r[0].status).toBe('ok');
  });

  it('second person: first-person pronouns are an issue', () => {
    const lines = splitLines('I opened the door for you.');
    const r = heuristicAnalyze(lines, 'second');
    expect(r[0].status).toBe('issue');
  });

  it('third limited: bare I is an issue', () => {
    const lines = splitLines('I should not be here, she thought.');
    const r = heuristicAnalyze(lines, 'third_limited');
    expect(r[0].status).toBe('issue');
  });

  it('third objective: interior verb is an issue', () => {
    const lines = splitLines('He knew it was over.');
    const r = heuristicAnalyze(lines, 'third_objective');
    expect(r[0].status).toBe('issue');
    expect(r[0].notes).toMatch(/interior|objective/i);
  });

  it('blank line is ok with spacing note', () => {
    const lines = splitLines('A\n\nB');
    const r = heuristicAnalyze(lines, 'third_limited');
    expect(r[1].status).toBe('ok');
    expect(r[1].notes).toMatch(/Blank/);
  });

  it('stripQuotedForHeuristic removes quoted spans', () => {
    expect(stripQuotedForHeuristic('x "I" y')).not.toMatch(/\bI\b/);
  });

  it('stripQuotedForHeuristic removes curly double-quoted spans', () => {
    expect(stripQuotedForHeuristic('x \u201CI\u201D y')).not.toMatch(/\bI\b/);
  });

  it('ignoreDialogue skips pronouns inside curly double quotes', () => {
    const lines = splitLines('She said, \u201CI am leaving.\u201D');
    const withOpt = heuristicAnalyze(lines, 'third_limited', { ignoreDialogue: true });
    expect(withOpt[0].status).toBe('ok');
    const plain = heuristicAnalyze(lines, 'third_limited');
    expect(plain[0].status).toBe('issue');
  });

  it('ignoreDialogue skips pronouns inside curly single quotes', () => {
    const lines = splitLines('She said, \u2018I am leaving.\u2019');
    const withOpt = heuristicAnalyze(lines, 'third_limited', { ignoreDialogue: true });
    expect(withOpt[0].status).toBe('ok');
    const plain = heuristicAnalyze(lines, 'third_limited');
    expect(plain[0].status).toBe('issue');
  });

  it('ignoreDialogue skips pronouns inside straight double quotes', () => {
    const lines = splitLines('She said, "I am leaving."');
    const withOpt = heuristicAnalyze(lines, 'third_limited', { ignoreDialogue: true });
    expect(withOpt[0].status).toBe('ok');
    const plain = heuristicAnalyze(lines, 'third_limited');
    expect(plain[0].status).toBe('issue');
  });

  it('ignoreDialogue skips pronouns inside guillemets', () => {
    const lines = splitLines('She thought, «I should go.»');
    const withOpt = heuristicAnalyze(lines, 'third_limited', { ignoreDialogue: true });
    expect(withOpt[0].status).toBe('ok');
    const plain = heuristicAnalyze(lines, 'third_limited');
    expect(plain[0].status).toBe('issue');
  });

  it('ignoreDialogue skips English pronouns inside German-style low-high quotes', () => {
    const lines = splitLines('She said \u201eI am leaving.\u201c now.');
    const withOpt = heuristicAnalyze(lines, 'third_limited', { ignoreDialogue: true });
    expect(withOpt[0].status).toBe('ok');
    const plain = heuristicAnalyze(lines, 'third_limited');
    expect(plain[0].status).toBe('issue');
  });

  it('first person: lines about other people are fine once there is a narrator', () => {
    const r = heuristicAnalyze(['I waited.', 'She walked in alone.'], 'first');
    expect(r.map((x) => x.status)).toEqual(['ok', 'ok']);
  });

  it('first person: another person\u2019s inner state is a suggestion', () => {
    const r = heuristicAnalyze(['I waited.', 'Dana secretly hoped it would rain.'], 'first');
    expect(r[1].status).toBe('suggestion');
    expect(r[1].notes).toMatch(/Dana hoped/);
  });

  it('third limited: flags a second character\u2019s thoughts, not the first\u2019s', () => {
    const r = heuristicAnalyze(['Mara knew the way.', 'She felt cold.', 'Theo wondered why.', 'Nobody knew.', 'Mara hoped.'], 'third_limited');
    expect(r.map((x) => x.status)).toEqual(['ok', 'ok', 'suggestion', 'ok', 'ok']);
    expect(r[2].notes).toMatch(/Theo.*Mara/);
  });

  it('omniscient allows many minds', () => {
    const r = heuristicAnalyze(['Mara knew the way.', 'Theo wondered why.'], 'third_omniscient');
    expect(r.every((x) => x.status === 'ok')).toBe(true);
  });

  it('notes name the words that were found', () => {
    expect(heuristicAnalyze(['My hands shook and I ran.'], 'third_limited')[0].notes).toMatch(/\u201cmy\u201d, \u201cI\u201d/);
  });

  it('ignoreDialogue does not mistake apostrophes for quotes', () => {
    const r = heuristicAnalyze(["She didn't see that I wasn't there."], 'third_limited', { ignoreDialogue: true });
    expect(r[0].status).toBe('issue');
    const q = heuristicAnalyze(["She said, 'I can't stay.'", '\u2018I can\u2019t stay,\u2019 she said.'], 'third_limited', { ignoreDialogue: true });
    expect(q.map((x) => x.status)).toEqual(['ok', 'ok']);
  });

  it('summary counts written lines only', () => {
    const r = heuristicAnalyze(['I ran.', '', 'He ran.'], 'third_limited');
    expect(heuristicSummary(r)).toMatch(/Checked 2 lines: 1 likely issue and 0 worth a look/);
  });

  it('limited third may change viewpoint at a scene break', () => {
    const text = ['Mara knew the way.', '', '***', '', 'Theo wondered why.', 'Mara hoped he would ask.'];
    expect(heuristicAnalyze(text, 'third_limited').map((r) => r.status)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'suggestion']);
  });
});

describe('scenes', () => {
  it('splits on common breaks and not on prose', () => {
    const lines = ['a', '* * *', 'b', '', 'c', '---', '# Two', 'd', 'Chapter Three: Home', 'e', 'Part of me left.', 'I'];
    expect(splitScenes(lines)).toEqual([[0], [2, 4], [7], [9, 10, 11]]);
  });

  it('reports person, tense and minds, leaving out dialogue', () => {
    const [one, two] = mapScenes([
      'Mara knew the room. She sat down.',
      '"I am here and I know you," he said.',
      'My coat was wet.',
      '***',
      'I open the door. I am late and she is gone.',
    ]);
    expect(one).toMatchObject({ start: 1, end: 3, person: 'third', tense: 'past', minds: [{ name: 'Mara', count: 1 }] });
    expect(one.lines.map((l) => l.person)).toEqual(['third', 'third', 'first']);
    expect(two).toMatchObject({ start: 5, person: 'first', tense: null });
  });
});
