import { useState } from 'react';
import type { LineRow } from './reviewExport';

/** Fix a line where its note is, instead of hunting for it in the draft. */
export function LineEditor({ row, onSave }: { row: LineRow; onSave: (line: number, value: string) => void }) {
  const [value, setValue] = useState<string | null>(null);
  if (value === null) {
    return (
      <p className="line-actions">
        <button type="button" className="btn-link" aria-label={`Edit line ${row.line}`} onClick={() => setValue(row.original)}>
          Edit this line
        </button>
        {row.suggested && (
          <button
            type="button"
            className="btn-link"
            aria-label={`Use the suggestion for line ${row.line}`}
            onClick={() => onSave(row.line, row.suggested ?? row.original)}
          >
            Use the suggestion
          </button>
        )}
      </p>
    );
  }
  return (
    <form
      className="line-editor"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(row.line, value);
        setValue(null);
      }}
    >
      <textarea
        className="textarea textarea--compact"
        aria-label={`Line ${row.line}`}
        value={value}
        autoFocus
        onChange={(e) => setValue(e.target.value)}
      />
      <button type="submit" className="btn-secondary">
        Save line
      </button>{' '}
      <button type="button" className="btn-link" onClick={() => setValue(null)}>
        Cancel
      </button>
    </form>
  );
}
