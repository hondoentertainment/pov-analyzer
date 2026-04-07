import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));

let app;

beforeAll(async () => {
  process.env.OLLAMA_BASE_URL = 'http://127.0.0.1:59998';
  process.env.OLLAMA_TIMEOUT_MS = '3000';
  process.env.SERVER_LOG_SILENT = '1';
  const { createApp } = await import('./app.mjs');
  const { loadConfig } = await import('./config.mjs');
  app = createApp(loadConfig());
});

describe('createApp HTTP', () => {
  it('GET /api/health returns ok, version, and X-Request-Id', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.version).toBe(pkg.version);
    expect(typeof res.headers['x-request-id']).toBe('string');
    expect(res.headers['x-request-id'].length).toBeGreaterThan(0);
    expect(res.body).toHaveProperty('ollama');
    expect(res.body).toHaveProperty('limits');
  });

  it('honors incoming X-Request-Id', async () => {
    const id = 'test-req-id-123';
    const res = await request(app).get('/api/health').set('X-Request-Id', id).expect(200);
    expect(res.headers['x-request-id']).toBe(id);
  });

  it('POST /api/analyze rejects empty text', async () => {
    const res = await request(app).post('/api/analyze').send({ text: '   \n' }).expect(400);
    expect(res.body.error).toBe('No text provided.');
  });

  it('POST /api/analyze accepts minimal text (heuristic when Ollama unreachable)', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .send({ text: 'Hello world.', desiredPov: 'third_limited' })
      .expect(200);
    expect(Array.isArray(res.body.lines)).toBe(true);
    expect(res.body.lines.length).toBeGreaterThan(0);
    expect(res.body.mode).toBe('heuristic');
  });

  it('POST /api/upload rejects missing file', async () => {
    const res = await request(app).post('/api/upload').expect(400);
    expect(res.body.error).toMatch(/no file/i);
  });

  it('POST /api/upload rejects wrong multipart field name', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('wrongname', Buffer.from('hello'), 'x.txt')
      .expect(400);
    expect(res.body.error).toMatch(/field name/i);
  });
});
