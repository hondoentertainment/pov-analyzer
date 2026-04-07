export type LineRow = {
  line: number;
  original: string;
  status: string;
  notes: string;
  suggested: string | null;
};

function escCell(s: string) {
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildMarkdownReview(
  summary: string | null,
  rows: LineRow[],
  mode: string | null,
  povLabel: string,
  povGuidelines?: string,
  exportCaption?: string
) {
  const parts: string[] = [`# POV review`, ``, `**Target POV:** ${povLabel}`, ''];
  if (povGuidelines?.trim()) {
    parts.push('**Extra guidelines:**', '', povGuidelines.trim(), '');
  }
  if (mode) parts.push(`**Mode:** ${mode}`, '');
  if (summary) parts.push('## Overview', '', summary, '');
  if (exportCaption?.trim()) {
    parts.push('', `_${exportCaption.trim()}_`, '');
  }
  parts.push('## Line-by-line', '', '| # | Status | Original | Notes | Suggested |', '|---|--------|----------|-------|-----------|');
  for (const r of rows) {
    const orig = (r.original || '·').replace(/\|/g, '\\|').replace(/\n/g, ' ');
    const notes = (r.notes || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
    const sug = (r.suggested || '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
    parts.push(`| ${r.line} | ${r.status} | ${orig} | ${notes} | ${sug} |`);
  }
  return parts.join('\n');
}

export function buildCsv(rows: LineRow[]) {
  const header = ['line', 'status', 'original', 'notes', 'suggested'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [r.line, r.status, escCell(r.original ?? ''), escCell(r.notes ?? ''), escCell(r.suggested ?? '')].join(',')
    );
  }
  return lines.join('\r\n');
}

export function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
