import { describe, it, expect } from 'vitest';
import { foldSseChunk } from './sseParse';

describe('foldSseChunk', () => {
  it('parses a single complete SSE frame', () => {
    const { carry, events } = foldSseChunk('data: {"type":"start","totalChunks":2}\n\n', '');
    expect(carry).toBe('');
    expect(events).toEqual([{ type: 'start', totalChunks: 2 }]);
  });

  it('accumulates partial frames across chunks', () => {
    const a = foldSseChunk('data: {"type":"pro', '');
    expect(a.events).toEqual([]);
    expect(a.carry).toContain('data:');

    const b = foldSseChunk('gress","chunk":1,"total":2}\n\n', a.carry);
    expect(b.carry).toBe('');
    expect(b.events).toEqual([{ type: 'progress', chunk: 1, total: 2 }]);
  });

  it('emits multiple events from one buffer', () => {
    const raw =
      'data: {"type":"start","totalChunks":1}\n\n' + 'data: {"type":"complete","mode":"heuristic"}\n\n';
    const { events, carry } = foldSseChunk(raw, '');
    expect(carry).toBe('');
    expect(events).toHaveLength(2);
    expect(events[0].type).toBe('start');
    expect(events[1].type).toBe('complete');
  });

  it('skips invalid JSON in data line', () => {
    const { events } = foldSseChunk('data: not-json\n\n', '');
    expect(events).toEqual([]);
  });
});
