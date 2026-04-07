/**
 * CI helper: POST /api/analyze/stream and assert we see start + complete|error frames.
 * Expects a running server at BASE_URL (default http://127.0.0.1:8787).
 */
const base = (process.env.BASE_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');

function foldSseChunk(buffer, carry) {
  let combined = carry + buffer;
  const events = [];
  let sep;
  while ((sep = combined.indexOf('\n\n')) >= 0) {
    const block = combined.slice(0, sep);
    combined = combined.slice(sep + 2);
    const dataLine = block.split('\n').find((l) => l.startsWith('data:'));
    if (!dataLine) continue;
    const json = dataLine.slice(5).trim();
    try {
      events.push(JSON.parse(json));
    } catch {
      /* skip */
    }
  }
  return { carry: combined, events };
}

async function main() {
  const res = await fetch(`${base}/api/analyze/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: 'She arrived.\nHe left.',
      desiredPov: 'third_limited',
    }),
  });
  if (!res.ok) {
    console.error('verify-sse: HTTP', res.status);
    process.exit(1);
  }
  const reader = res.body?.getReader();
  if (!reader) {
    console.error('verify-sse: no body');
    process.exit(1);
  }
  const dec = new TextDecoder();
  let carry = '';
  let sawStart = false;
  let sawTerminal = false;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const { carry: next, events } = foldSseChunk(dec.decode(value, { stream: true }), carry);
    carry = next;
    for (const ev of events) {
      if (ev.type === 'start') sawStart = true;
      if (ev.type === 'complete' || ev.type === 'error' || ev.type === 'cancelled') sawTerminal = true;
    }
    if (sawStart && sawTerminal) break;
  }
  if (!sawStart) {
    console.error('verify-sse: missing start event');
    process.exit(1);
  }
  if (!sawTerminal) {
    console.error('verify-sse: missing complete/error/cancelled event');
    process.exit(1);
  }
  console.log('verify-sse: ok');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
