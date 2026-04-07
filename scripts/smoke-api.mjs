#!/usr/bin/env node
/**
 * Optional HTTP smoke against a running server (default http://127.0.0.1:8787).
 * - Always: GET /api/health
 * - If RUN_OLLAMA_TESTS=1: POST /api/analyze with a one-line sample (needs working Ollama)
 *
 * Usage:
 *   npm start   # other terminal
 *   npm run smoke
 *   RUN_OLLAMA_TESTS=1 npm run smoke
 */
const base = (process.env.SMOKE_BASE_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');

async function main() {
  const healthRes = await fetch(`${base}/api/health`);
  if (!healthRes.ok) {
    console.error(`smoke: health HTTP ${healthRes.status}`);
    process.exit(1);
  }
  const health = await healthRes.json();
  if (!health.ok) {
    console.error('smoke: health body not ok');
    process.exit(1);
  }
  if (typeof health.version !== 'string') {
    console.error('smoke: health missing version');
    process.exit(1);
  }
  console.log(`smoke: health ok (version ${health.version})`);

  if (process.env.RUN_OLLAMA_TESTS === '1') {
    const analyzeRes = await fetch(`${base}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'She walked away.', desiredPov: 'first' }),
    });
    if (!analyzeRes.ok) {
      const errText = await analyzeRes.text();
      console.error(`smoke: analyze HTTP ${analyzeRes.status}`, errText.slice(0, 200));
      process.exit(1);
    }
    const data = await analyzeRes.json();
    if (!Array.isArray(data.lines) || data.lines.length < 1) {
      console.error('smoke: analyze missing lines');
      process.exit(1);
    }
    console.log(`smoke: analyze ok (mode ${data.mode ?? 'unknown'})`);
  }
}

main().catch((e) => {
  console.error('smoke:', e);
  process.exit(1);
});
