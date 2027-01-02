import { useMemo } from 'react';
import { mapScenes, splitLines } from '../server/heuristic.mjs';
import type { LineRow } from './reviewExport';

const PERSON = { first: 'First person', second: 'Second person', third: 'Third person' };

/** One strip per scene, one block per line. It shows where the drift is before you read any notes. */
export function SceneMap({ rows, onPick }: { rows: LineRow[]; onPick: (line: number) => void }) {
  const scenes = useMemo(() => mapScenes(splitLines(rows.map((r) => r.original).join('\n'))), [rows]);
  const status = useMemo(() => new Map(rows.map((r) => [r.line, r.status])), [rows]);
  if (!scenes.length) return null;

  return (
    <section className="scene-map" aria-labelledby="scene-map-title">
      <h2 id="scene-map-title">Scene map</h2>
      <p className="scene-key">
        <span className="swatch swatch--first" /> first person <span className="swatch swatch--second" /> second{' '}
        <span className="swatch swatch--third" /> third <span className="swatch" /> neither{' '}
        <span className="swatch swatch--flag" /> flagged
      </p>
      <ol>
        {scenes.map((scene, i) => {
          const flagged = scene.lines.filter((l) => status.get(l.line) !== 'ok');
          const off = scene.tense === 'past' ? 'present' : scene.tense === 'present' ? 'past' : null;
          const shifts = off ? scene.lines.filter((l) => l.tense === off) : [];
          return (
            <li key={scene.start}>
              <h3>
                Scene {i + 1}{' '}
                <span>
                  lines {scene.start}–{scene.end}
                </span>
              </h3>
              <div className="scene-strip" aria-hidden="true">
                {scene.lines.map((l) => (
                  <i
                    key={l.line}
                    className={`${l.person ? `swatch--${l.person}` : ''} ${status.get(l.line) !== 'ok' ? 'flag' : ''}`}
                  />
                ))}
              </div>
              <p>
                {scene.person ? PERSON[scene.person] : 'No clear person'}
                {scene.tense && (scene.tense === 'mixed' ? ', mixed tense' : `, ${scene.tense} tense`)}
                {scene.minds.length > 0 && (
                  <>
                    . Inner thoughts of {scene.minds.map((m) => m.name).join(' and ')}
                  </>
                )}
                .
              </p>
              {(flagged.length > 0 || shifts.length > 0) && (
                <p className="scene-jumps">
                  {flagged.slice(0, 12).map((l) => (
                    <button key={l.line} type="button" className="chip" onClick={() => onPick(l.line)}>
                      Line {l.line}
                    </button>
                  ))}
                  {shifts.slice(0, 6).map((l) => (
                    <button key={`t${l.line}`} type="button" className="chip" onClick={() => onPick(l.line)}>
                      Line {l.line}: {off} tense
                    </button>
                  ))}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
