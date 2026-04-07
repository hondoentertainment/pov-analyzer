import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function envInt(name, fallback, min = 1, max = 10_000_000) {
  const n = Number(process.env[name]);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

/**
 * @returns {typeof import('./config.mjs').AppConfig}
 */
export function loadConfig() {
  const distDir = path.join(__dirname, '..', 'dist');
  const serveStatic = process.env.SERVE_STATIC === '1' || process.env.SERVE_STATIC === 'true';
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProd = nodeEnv === 'production';

  const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    nodeEnv,
    isProd,
    port: envInt('PORT', 8787, 1, 65_535),
    serveStatic,
    distDir,
    maxLines: envInt('MAX_DOCUMENT_LINES', 8000, 100, 50_000),
    maxChars: envInt('MAX_DOCUMENT_CHARS', 500_000, 10_000, 2_000_000),
    jsonLimit: process.env.JSON_BODY_LIMIT || '12mb',
    uploadMaxBytes: envInt('UPLOAD_MAX_BYTES', 12 * 1024 * 1024, 1_000_000, 50 * 1024 * 1024),
    allowedOrigins,
    trustProxy: process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true',
    rateLimitWindowMs: envInt('RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000, 10_000, 3_600_000),
    rateLimitAnalyzeMax: envInt('RATE_LIMIT_ANALYZE_MAX', 120, 1, 10_000),
    rateLimitUploadMax: envInt('RATE_LIMIT_UPLOAD_MAX', 200, 1, 20_000),
    rateLimitHealthMax: envInt('RATE_LIMIT_HEALTH_MAX', 300, 10, 10_000),
  };
}

/** @typedef {{
 *   nodeEnv: string,
 *   isProd: boolean,
 *   port: number,
 *   serveStatic: boolean,
 *   distDir: string,
 *   maxLines: number,
 *   maxChars: number,
 *   jsonLimit: string,
 *   uploadMaxBytes: number,
 *   allowedOrigins: string[],
 *   trustProxy: boolean,
 *   rateLimitWindowMs: number,
 *   rateLimitAnalyzeMax: number,
 *   rateLimitUploadMax: number,
 *   rateLimitHealthMax: number,
 * }} AppConfig */
