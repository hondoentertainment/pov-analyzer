export type HeuristicRow = {
  line: number;
  original: string;
  status: 'ok' | 'issue' | 'suggestion';
  notes: string;
  suggested: null;
};

export function splitLines(text: string): string[];
export function stripQuotedForHeuristic(s: string): string;
export function heuristicAnalyze(
  lines: string[],
  desiredPov: string,
  options?: { ignoreDialogue?: boolean }
): HeuristicRow[];
export function heuristicSummary(rows: { status: string; original: string }[]): string;

export type Person = 'first' | 'second' | 'third';
export type SceneMap = {
  /** 1-based, like the table. */
  start: number;
  end: number;
  person: Person | null;
  tense: 'past' | 'present' | 'mixed' | null;
  minds: { name: string; count: number }[];
  lines: { line: number; person: Person | null; tense: 'past' | 'present' | null; minds: string[] }[];
};

export function isSceneBreak(line: string): boolean;
export function splitScenes(lines: string[]): number[][];
export function mapScenes(lines: string[]): SceneMap[];
