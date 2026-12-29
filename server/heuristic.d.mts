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
