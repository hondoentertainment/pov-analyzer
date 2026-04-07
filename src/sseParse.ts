/**
 * Incrementally parse Server-Sent Events frames (lines ending with \n\n).
 * Each frame may contain a line `data: <json>`. Invalid JSON lines are skipped.
 */
export function foldSseChunk(
  buffer: string,
  carry: string
): { carry: string; events: Record<string, unknown>[] } {
  let combined = carry + buffer;
  const events: Record<string, unknown>[] = [];
  let sep: number;
  while ((sep = combined.indexOf('\n\n')) >= 0) {
    const block = combined.slice(0, sep);
    combined = combined.slice(sep + 2);
    const dataLine = block.split('\n').find((l) => l.startsWith('data:'));
    if (!dataLine) continue;
    const json = dataLine.slice(5).trim();
    try {
      events.push(JSON.parse(json) as Record<string, unknown>);
    } catch {
      /* malformed chunk; wait for next frame */
    }
  }
  return { carry: combined, events };
}
