import { describe, it, expect } from 'vitest';
import { splitLines, heuristicAnalyze, stripQuotedForHeuristic } from './heuristic.mjs';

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
});
