import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildCsv,
  buildMarkdownReview,
  buildSuggestedPatchText,
  downloadText,
  type LineRow,
} from './reviewExport';
import { apiUrl } from './apiBase';
import { readDraft, replaceLine, reviewInBrowser, SAMPLE_TEXT } from './browserReview';
import { LineEditor } from './LineEditor';
import { SceneMap } from './SceneMap';
import { foldSseChunk } from './sseParse';
import './App.css';

type PovKey = 'first' | 'second' | 'third_limited' | 'third_omniscient' | 'third_objective';

type LineFilter = 'all' | 'flagged' | 'issue' | 'suggestion';

type LlmError = { code: string; message: string };

const STORAGE_KEY = 'pov-analyzer-session-v1';

const POV_OPTIONS: { value: PovKey; label: string }[] = [
  { value: 'first', label: 'First person' },
  { value: 'second', label: 'Second person' },
  { value: 'third_limited', label: 'Third person limited' },
  { value: 'third_omniscient', label: 'Third person omniscient' },
  { value: 'third_objective', label: 'Third person objective' },
];

const POV_SET = new Set<PovKey>(POV_OPTIONS.map((o) => o.value));

function filterRows(rows: LineRow[], lineFilter: LineFilter): LineRow[] {
  if (lineFilter === 'issue') return rows.filter((r) => r.status === 'issue');
  if (lineFilter === 'suggestion') return rows.filter((r) => r.status === 'suggestion');
  if (lineFilter === 'flagged') return rows.filter((r) => r.status === 'issue' || r.status === 'suggestion');
  return rows;
}

type SessionSlice = {
  text?: string;
  desiredPov?: string;
  povGuidelines?: string;
  ignoreDialogueHeuristic?: boolean;
  lineFilter?: LineFilter;
  exportVisibleOnly?: boolean;
};

function loadSession(): SessionSlice {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SessionSlice;
  } catch {
    return {};
  }
}

function parsePov(v: unknown): PovKey {
  return typeof v === 'string' && POV_SET.has(v as PovKey) ? (v as PovKey) : 'third_limited';
}

function parseLineFilter(v: unknown): LineFilter {
  return v === 'all' || v === 'flagged' || v === 'issue' || v === 'suggestion' ? v : 'flagged';
}

export default function App() {
  const init = loadSession();
  const [text, setText] = useState(() => (typeof init.text === 'string' ? init.text : ''));
  const [desiredPov, setDesiredPov] = useState<PovKey>(() => parsePov(init.desiredPov));
  const [povGuidelines, setPovGuidelines] = useState(() =>
    typeof init.povGuidelines === 'string' ? init.povGuidelines : ''
  );
  const [ignoreDialogueHeuristic, setIgnoreDialogueHeuristic] = useState(
    () => init.ignoreDialogueHeuristic !== false
  );
  const [exportVisibleOnly, setExportVisibleOnly] = useState(() => init.exportVisibleOnly === true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [rows, setRows] = useState<LineRow[] | null>(null);
  const [mode, setMode] = useState<string | null>(null);
  const [llmError, setLlmError] = useState<LlmError | null>(null);
  const [chunkCount, setChunkCount] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ chunk: number; total: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  /** False when no API answers, as on a static host. Reviews then run in the page. */
  const [apiUp, setApiUp] = useState<boolean | null>(null);
  const [ollamaUp, setOllamaUp] = useState<boolean | null>(null);
  const [ollamaInfo, setOllamaInfo] = useState<{ model: string; baseUrl: string } | null>(null);
  const [limits, setLimits] = useState<{ maxLines: number; maxChars: number } | null>(null);
  const [ollamaChunkLines, setOllamaChunkLines] = useState<number | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [lineFilter, setLineFilter] = useState<LineFilter>(() => parseLineFilter(init.lineFilter));
  const [okSectionOpen, setOkSectionOpen] = useState(false);
  const [reviewStartedAt, setReviewStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const jumpAnchorRef = useRef<number | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const payload: SessionSlice = {
        text,
        desiredPov,
        povGuidelines,
        ignoreDialogueHeuristic,
        lineFilter,
        exportVisibleOnly,
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        /* quota / private mode */
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [text, desiredPov, povGuidelines, ignoreDialogueHeuristic, lineFilter, exportVisibleOnly]);

  useEffect(() => {
    fetch(apiUrl('/api/health'))
      .then(async (r) => {
        if (!r.ok) throw new Error('health failed');
        return r.json();
      })
      .then((d) => {
        setApiUp(true);
        setOllamaUp(Boolean(d.ollama?.up));
        if (d.ollama?.model && d.ollama?.baseUrl) {
          setOllamaInfo({ model: d.ollama.model, baseUrl: d.ollama.baseUrl });
        } else {
          setOllamaInfo(null);
        }
        if (d.limits?.maxLines != null && d.limits?.maxChars != null) {
          setLimits({ maxLines: d.limits.maxLines, maxChars: d.limits.maxChars });
        }
        if (typeof d.ollama?.chunkLines === 'number') {
          setOllamaChunkLines(d.ollama.chunkLines);
        } else {
          setOllamaChunkLines(null);
        }
      })
      .catch(() => {
        setApiUp(false);
        setOllamaUp(false);
        setOllamaInfo(null);
        setOllamaChunkLines(null);
      });
  }, []);

  const applyComplete = useCallback((data: Record<string, unknown>) => {
    setSummary(typeof data.summary === 'string' ? data.summary : null);
    setRows(Array.isArray(data.lines) ? (data.lines as LineRow[]) : null);
    setMode(typeof data.mode === 'string' ? data.mode : null);
    const le = data.llmError;
    setLlmError(
      le && typeof le === 'object' && typeof (le as LlmError).code === 'string' && typeof (le as LlmError).message === 'string'
        ? (le as LlmError)
        : null
    );
    setChunkCount(typeof data.chunkCount === 'number' ? data.chunkCount : null);
  }, []);

  const povLabel = useMemo(
    () => POV_OPTIONS.find((o) => o.value === desiredPov)?.label ?? desiredPov,
    [desiredPov]
  );

  const clearSavedDraft = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setText('');
    setDesiredPov('third_limited');
    setPovGuidelines('');
    setIgnoreDialogueHeuristic(true);
    setLineFilter('flagged');
    setExportVisibleOnly(false);
    setRows(null);
    setSummary(null);
    setMode(null);
    setLlmError(null);
    setChunkCount(null);
    setFileName(null);
    setError(null);
  }, []);

  const onFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      setText(await readDraft(file));
      setFileName(file.name);
      setRows(null);
      setSummary(null);
      setMode(null);
      setLlmError(null);
      setChunkCount(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The file could not be read.');
    }
  }, []);

  useEffect(() => {
    if (!loading || reviewStartedAt == null) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - reviewStartedAt) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [loading, reviewStartedAt]);

  const analyze = useCallback(async () => {
    setError(null);
    setLoading(true);
    setRows(null);
    setSummary(null);
    setMode(null);
    setLlmError(null);
    setChunkCount(null);
    setOkSectionOpen(false);
    setProgress(null);
    setReviewStartedAt(Date.now());
    setElapsedSec(0);

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const inBrowser = () => {
        setApiUp(false);
        applyComplete(reviewInBrowser(text, desiredPov, ignoreDialogueHeuristic));
      };
      if (apiUp === false) return inBrowser();

      const res = await fetch(apiUrl('/api/analyze/stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, desiredPov, povGuidelines, ignoreDialogueHeuristic }),
        signal: ac.signal,
      }).catch((e: unknown) => {
        if (ac.signal.aborted) throw e;
        return null;
      });

      // A static host answers with a page or a plain error, and never with the API's own formats.
      if (!res || !/event-stream|json/.test(res.headers.get('Content-Type') ?? '')) return inBrowser();

      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const j = (await res.json()) as { error?: string };
          if (typeof j.error === 'string') msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response body');

      const dec = new TextDecoder();
      let carry = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        const { carry: next, events } = foldSseChunk(chunk, carry);
        carry = next;
        for (const ev of events) {
          if (ev.type === 'start') {
            const total = Number(ev.totalChunks) || 1;
            setProgress({ chunk: 0, total });
          }
          if (ev.type === 'progress') {
            setProgress({ chunk: Number(ev.chunk), total: Number(ev.total) });
          }
          if (ev.type === 'complete') {
            applyComplete(ev);
          }
          if (ev.type === 'cancelled') {
            setError('Review cancelled.');
          }
          if (ev.type === 'error') {
            throw new Error(typeof ev.error === 'string' ? ev.error : 'Stream error');
          }
        }
      }
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        setError('Review cancelled.');
      } else {
        setError(e instanceof Error ? e.message : 'Request failed');
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
      setProgress(null);
      setReviewStartedAt(null);
      setElapsedSec(0);
    }
  }, [text, desiredPov, povGuidelines, ignoreDialogueHeuristic, applyComplete, apiUp]);

  const issueCount = rows?.filter((r) => r.status === 'issue').length ?? 0;
  const suggestCount = rows?.filter((r) => r.status === 'suggestion').length ?? 0;
  const okCount = rows?.filter((r) => r.status === 'ok').length ?? 0;

  const filteredMain = useMemo(() => {
    if (!rows) return [];
    return filterRows(rows, lineFilter);
  }, [rows, lineFilter]);

  const okOnlyRows = useMemo(() => {
    if (!rows) return [];
    return rows.filter((r) => r.status === 'ok');
  }, [rows]);

  const showSplitOk = Boolean(rows?.length && okOnlyRows.length > 0 && lineFilter !== 'all');

  const exportRows = exportVisibleOnly ? filteredMain : rows;

  const exportMd = useCallback(() => {
    if (!exportRows?.length || !rows?.length) return;
    const cap = exportVisibleOnly
      ? 'This export includes only rows visible with the current table filter (not the full manuscript review).'
      : undefined;
    const md = buildMarkdownReview(summary, exportRows, mode, povLabel, povGuidelines, cap);
    downloadText(
      exportVisibleOnly ? 'pov-review-filtered.md' : 'pov-review.md',
      md,
      'text/markdown;charset=utf-8'
    );
  }, [exportRows, rows, summary, mode, povLabel, povGuidelines, exportVisibleOnly]);

  const exportCsv = useCallback(() => {
    if (!exportRows?.length || !rows?.length) return;
    downloadText(
      exportVisibleOnly ? 'pov-review-filtered.csv' : 'pov-review.csv',
      buildCsv(exportRows),
      'text/csv;charset=utf-8'
    );
  }, [exportRows, rows, exportVisibleOnly]);

  const exportPatch = useCallback(() => {
    if (!exportRows?.length) return;
    const txt = buildSuggestedPatchText(exportRows);
    if (!txt.trim()) {
      setError('No suggested rewrites in the current export scope.');
      return;
    }
    downloadText(
      exportVisibleOnly ? 'pov-suggestions-filtered.md' : 'pov-suggestions.md',
      txt,
      'text/markdown;charset=utf-8'
    );
  }, [exportRows, exportVisibleOnly]);

  const showLine = useCallback((line: number) => {
    setLineFilter('all');
    jumpAnchorRef.current = line;
    window.setTimeout(() => {
      const el = document.getElementById(`line-row-${line}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    }, 0);
  }, []);

  /** Rules are instant, so they run again on the whole draft. A model review is slow, so only this row changes. */
  const saveLine = useCallback(
    (line: number, value: string) => {
      const next = replaceLine(text, line, value);
      setText(next);
      if (mode !== 'ollama') {
        applyComplete({ ...reviewInBrowser(next, desiredPov, ignoreDialogueHeuristic), mode });
        return;
      }
      setRows(
        (current) =>
          current?.map((r) =>
            r.line === line
              ? { ...r, original: value, status: 'ok', notes: 'You changed this line. Run the review again to check it.', suggested: null }
              : r
          ) ?? null
      );
    },
    [text, mode, desiredPov, ignoreDialogueHeuristic, applyComplete]
  );

  /** Editing the draft by hand moves lines, and the table would then point at the wrong ones. */
  const stale = useMemo(() => Boolean(rows) && rows?.map((r) => r.original).join('\n') !== text.replace(/\r\n?/g, '\n'), [rows, text]);

  const jumpToNextFlagged = useCallback(() => {
    const flagged = filteredMain.filter((r) => r.status === 'issue' || r.status === 'suggestion');
    if (!flagged.length) return;
    const anchor = jumpAnchorRef.current ?? 0;
    const next = flagged.find((r) => r.line > anchor) ?? flagged[0];
    jumpAnchorRef.current = next.line;
    const el = document.getElementById(`line-row-${next.line}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    window.setTimeout(() => el?.focus({ preventScroll: true }), 300);
  }, [filteredMain]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement;
      const tag = tgt.tagName;

      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && tgt.id === 'body') {
        e.preventDefault();
        if (!loading && text.trim()) void analyze();
        return;
      }

      if (e.key === 'Escape' && loading) {
        e.preventDefault();
        abortRef.current?.abort();
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
        if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          jumpToNextFlagged();
          return;
        }
        const map: Record<string, LineFilter> = {
          '1': 'flagged',
          '2': 'issue',
          '3': 'suggestion',
          '4': 'all',
        };
        const next = map[e.key];
        if (next) {
          e.preventDefault();
          setLineFilter(next);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loading, text, analyze, jumpToNextFlagged]);

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">POV Analyzer</h1>
        <p className="tagline">
          Paste prose or upload a <strong>.txt</strong>, <strong>.md</strong>, or <strong>.docx</strong> file for a
          line-by-line check against your target point of view.{' '}
          {apiUp === false ? (
            <>Your text stays in this browser tab.</>
          ) : (
            <>
              Text is processed on your machine via <strong>Ollama</strong>—nothing is sent to a cloud LLM by this app.
            </>
          )}
        </p>
        {apiUp === false && (
          <p className="banner">
            <strong>Browser mode.</strong> No review server is connected, so this page checks each line with built-in rules:
            pronoun slips, inner thoughts and head-hopping. House rules and suggested rewrites need the full version, which
            runs on your computer with Ollama. The{' '}
            <a href="https://github.com/hondoentertainment/pov-analyzer#quick-start">README</a> shows how.
          </p>
        )}
        {apiUp && ollamaUp === false && (
          <p className="banner">
            <strong>Ollama</strong> is not reachable at{' '}
            <code>{ollamaInfo?.baseUrl ?? 'http://127.0.0.1:11434'}</code>. Start the Ollama app, run{' '}
            <code>ollama pull {ollamaInfo?.model ?? 'llama3.2'}</code>, then refresh. Until then, reviews use{' '}
            <strong>heuristic mode</strong> only.
          </p>
        )}
        {limits && (
          <p className="limits-hint">
            Server limits: up to <strong>{limits.maxLines.toLocaleString()}</strong> lines /{' '}
            <strong>{limits.maxChars.toLocaleString()}</strong> characters (large docs are reviewed in chunks).
            {ollamaChunkLines != null && (
              <>
                {' '}
                Section size ≈ <strong>{ollamaChunkLines}</strong> lines per Ollama request (see{' '}
                <code>OLLAMA_CHUNK_LINES</code>).
              </>
            )}
          </p>
        )}
        <p className="kbd-hint">
          Shortcuts: <kbd>Ctrl</kbd>+<kbd>Enter</kbd> in the text box to run a review ·{' '}
          <kbd>Alt</kbd>+<kbd>1</kbd>–<kbd>4</kbd> filter (Flagged / Issues / Suggestions / Everything) when not typing ·{' '}
          <kbd>Alt</kbd>+<kbd>N</kbd> next flagged row in the table · <kbd>Esc</kbd> cancel in-flight review
        </p>
        <details className="onboarding">
          <summary>First time here? Quick start</summary>
          <ol className="onboarding-list">
            <li>
              Optional: start <strong>Ollama</strong> and run <code>ollama pull &lt;model&gt;</code> for full reviews with rewrites.
              Without it, built-in rules do the check.
            </li>
            <li>Paste or upload prose, pick <strong>Desired POV</strong>, then <strong>Run line-by-line review</strong>.</li>
            <li>
              Large drafts run in <strong>sections</strong>; watch progress and use <strong>Cancel</strong> or <strong>Esc</strong> if
              needed.
            </li>
            <li>
              Use table filters and <strong>Export</strong> (Markdown, CSV, or <strong>Suggested rewrites</strong> for diff-friendly
              pairs).
            </li>
          </ol>
          <p className="onboarding-more">
            Full detail: <code>docs/USER-GUIDE.md</code> in the repository.
          </p>
        </details>
      </header>

      <main className="main">
        <section className="panel controls" aria-label="Review input">
          <label className="label" htmlFor="pov">
            Desired POV
          </label>
          <select
            id="pov"
            className="select"
            value={desiredPov}
            onChange={(e) => setDesiredPov(e.target.value as PovKey)}
          >
            {POV_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <label className="label" htmlFor="guidelines">
            Custom POV / house rules <span className="optional">(optional)</span>
          </label>
          <textarea
            id="guidelines"
            className="textarea textarea--compact"
            value={povGuidelines}
            onChange={(e) => setPovGuidelines(e.target.value)}
            placeholder="e.g. Single close third on Jordan only; no filter words; present tense…"
            spellCheck
          />

          <label className="check-row">
            <input
              id="ignore-dialogue"
              type="checkbox"
              checked={ignoreDialogueHeuristic}
              onChange={(e) => setIgnoreDialogueHeuristic(e.target.checked)}
            />
            <span>
              Built-in rules: ignore words inside quoted dialogue (straight, curly, or <strong>« guillemet »</strong> quotes).
              Full Ollama review is unchanged.
            </span>
          </label>

          <label className="label file-label">
            <span>Attach document</span>
            <input
              type="file"
              accept=".txt,.md,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={onFile}
            />
          </label>
          {fileName && <span className="file-meta">Loaded: {fileName}</span>}

          <label className="label" htmlFor="body">
            Text
          </label>
          <textarea
            id="body"
            className="textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Your scene or chapter…"
            spellCheck
          />

          <div className="run-row">
            {!text.trim() && (
              <button type="button" className="btn-secondary" onClick={() => setText(SAMPLE_TEXT)}>
                Try a sample
              </button>
            )}
            <button type="button" className="primary" onClick={() => void analyze()} disabled={loading || !text.trim()}>
              {loading ? 'Reviewing…' : 'Run line-by-line review'}
            </button>
            {loading && (
              <button type="button" className="btn-secondary" onClick={() => abortRef.current?.abort()}>
                Cancel
              </button>
            )}
          </div>
          <div className="analyze-live" aria-live="polite" aria-atomic="true">
            {progress && progress.total > 0 && (
              <p className="progress-line" role="status">
                {progress.chunk === 0
                  ? `Starting… (${progress.total} section${progress.total === 1 ? '' : 's'})`
                  : `Processing section ${progress.chunk} of ${progress.total}…`}
                {loading && elapsedSec > 0 ? ` · ${elapsedSec}s elapsed` : ''}
              </p>
            )}
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="btn-link" onClick={clearSavedDraft}>
            Clear saved draft (local storage)
          </button>
        </section>

        <section className="panel results" aria-label="Review results">
          {llmError && (
            <div className="llm-error" role="alert">
              <strong>Model error ({llmError.code})</strong>
              <p>{llmError.message}</p>
            </div>
          )}

          {(summary || mode || (rows && rows.length > 0)) && (
            <div className="summary">
              <h2>Overview</h2>
              {summary ? (
                <p className="summary-body">{summary}</p>
              ) : rows && rows.length > 0 ? (
                <p className="summary-body summary-body--muted">No summary text was returned for this run.</p>
              ) : null}
              {mode && (
                <p className="mode">
                  Mode:{' '}
                  <strong>
                    {mode === 'ollama'
                      ? 'full review (Ollama)'
                      : mode === 'heuristic'
                        ? 'heuristic only'
                        : mode === 'browser'
                          ? 'built-in rules, in your browser'
                          : 'full review'}
                  </strong>
                  {chunkCount != null && chunkCount > 0 && (
                    <>
                      {' '}
                      · sections: <strong>{chunkCount}</strong>
                    </>
                  )}
                  {issueCount + suggestCount > 0 && (
                    <>
                      {' '}
                      · flagged lines: <strong>{issueCount}</strong> issues, <strong>{suggestCount}</strong> suggestions
                      {okCount > 0 && (
                        <>
                          , <strong>{okCount}</strong> OK
                        </>
                      )}
                    </>
                  )}
                </p>
              )}
            </div>
          )}

          {stale && (
            <p className="banner" role="status">
              The draft has changed since this review. Run it again to update the map and to edit lines here.
            </p>
          )}
          {rows && rows.length > 0 && <SceneMap rows={rows} onPick={showLine} />}
          {rows && rows.length > 0 && (
            <div className="table-wrap">
              <div className="table-toolbar">
                <h2 className="table-title">Line-by-line</h2>
                <div className="toolbar-right">
                  <div className="chips" role="group" aria-label="Filter lines by status">
                    {(
                      [
                        ['flagged', 'Flagged'],
                        ['issue', 'Issues'],
                        ['suggestion', 'Suggestions'],
                        ['all', 'Everything'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={`chip ${lineFilter === value ? 'chip--on' : ''}`}
                        onClick={() => setLineFilter(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="export-inline">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => downloadText('draft.txt', text, 'text/plain;charset=utf-8')}
                    >
                      Save draft
                    </button>
                    <button type="button" className="btn-secondary" onClick={exportMd}>
                      Export Markdown
                    </button>
                    <button type="button" className="btn-secondary" onClick={exportCsv}>
                      Export CSV
                    </button>
                    <button type="button" className="btn-secondary" onClick={exportPatch}>
                      Suggested rewrites
                    </button>
                    <button type="button" className="btn-secondary" onClick={jumpToNextFlagged}>
                      Next flagged row
                    </button>
                  </div>
                </div>
              </div>
              <label className="check-row check-row--tight">
                <input
                  type="checkbox"
                  checked={exportVisibleOnly}
                  onChange={(e) => setExportVisibleOnly(e.target.checked)}
                />
                <span>
                  Exports use <strong>visible rows only</strong> (current filter). Off = full review (all lines).
                </span>
              </label>

              <table className="grid" aria-label="Line by line POV review">
                <caption className="sr-only">
                  Original lines, status, and notes. Use Next flagged row or Alt+N to move through issues and suggestions.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Original</th>
                    <th scope="col">Status</th>
                    <th scope="col">Notes &amp; recommendation</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMain.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="empty-filter">
                        No lines match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredMain.map((r) => (
                      <tr
                        key={r.line}
                        id={`line-row-${r.line}`}
                        className={`row row--${r.status}`}
                        tabIndex={-1}
                      >
                        <td className="num">{r.line}</td>
                        <td className="original">
                          <pre>{r.original || '·'}</pre>
                        </td>
                        <td className="status">{r.status}</td>
                        <td className="notes">
                          <p>{r.notes}</p>
                          {r.suggested && (
                            <div className="suggested">
                              <span className="suggested-label">Suggested line</span>
                              <pre>{r.suggested}</pre>
                            </div>
                          )}
                          {!stale && !loading && r.original.trim() && <LineEditor row={r} onSave={saveLine} />}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {showSplitOk && (
                <details
                  className="ok-collapsible"
                  open={okSectionOpen}
                  onToggle={(e) => setOkSectionOpen((e.target as HTMLDetailsElement).open)}
                >
                  <summary>
                    OK lines ({okOnlyRows.length}) — <span className="hint">hidden from main table for faster scanning</span>
                  </summary>
                  <table className="grid grid--nested" aria-label="OK lines only">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">Original</th>
                        <th scope="col">Status</th>
                        <th scope="col">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {okOnlyRows.map((r) => (
                        <tr key={r.line} className="row row--ok">
                          <td className="num">{r.line}</td>
                          <td className="original">
                            <pre>{r.original || '·'}</pre>
                          </td>
                          <td className="status">ok</td>
                          <td className="notes">
                            <p>{r.notes}</p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              )}
            </div>
          )}

          {!rows && !loading && !summary && (
            <p className="placeholder">Results will appear here after you run a review.</p>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>
          <strong>Privacy:</strong>{' '}
          {apiUp === false
            ? 'Files and pasted text are read and checked in this tab, and are not sent anywhere. The draft is saved in this browser until you clear it.'
            : 'Pasted text is sent only to this local API and Ollama on your machine. Files are read in the browser. Use a firewall-isolated or air-gapped setup for highly sensitive manuscripts if needed.'}
        </p>
        <p className="footer-packaging">
          <strong>Distribution:</strong> Use <code>docker-compose.yml</code> (API + UI + Ollama), optional{' '}
          <code>packaging/electron/</code> shell, and <code>docs/PACKAGING.md</code> for Tauri and LAN deploy notes.
        </p>
      </footer>
    </div>
  );
}
