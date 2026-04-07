import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import mammoth from 'mammoth';
import { loadConfig } from './config.mjs';
import { log, getRequestLogMeta } from './logger.mjs';
import {
  readAnalyzeBody,
  validateAnalyzeInputs,
  heuristicFallback,
  splitLines,
} from './analyze-common.mjs';
import { ollamaAnalyzeDocument, getOllamaPublicConfig } from './editor-llm.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let pkgVersion = '0.0.0';
try {
  const pkgPath = path.join(__dirname, '..', 'package.json');
  pkgVersion = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || '0.0.0';
} catch {
  /* ignore */
}

function ollamaBaseUrl() {
  return (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
}

function ollamaModel() {
  return process.env.OLLAMA_MODEL || 'llama3.2';
}

/**
 * @param {import('./config.mjs').AppConfig} [config]
 */
export function createApp(config = loadConfig()) {
  const app = express();

  if (config.trustProxy) {
    app.set('trust proxy', 1);
  }

  app.disable('x-powered-by');

  app.use((req, res, next) => {
    const id = req.get('X-Request-Id') || crypto.randomUUID();
    req.id = id;
    res.setHeader('X-Request-Id', id);
    next();
  });

  if (config.isProd) {
    app.use(
      helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
      })
    );
  }

  const corsOpts =
    config.allowedOrigins.length > 0
      ? { origin: config.allowedOrigins, credentials: false, maxAge: 86_400 }
      : { origin: true };
  app.use(cors(corsOpts));

  const rateSkip = () =>
    process.env.VITEST === 'true' || process.env.DISABLE_RATE_LIMIT === '1';

  const analyzeLimiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitAnalyzeMax,
    standardHeaders: true,
    legacyHeaders: false,
    skip: rateSkip,
    message: { error: 'Too many analyze requests. Try again later.' },
  });

  const uploadLimiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitUploadMax,
    standardHeaders: true,
    legacyHeaders: false,
    skip: rateSkip,
    message: { error: 'Too many uploads. Try again later.' },
  });

  const healthLimiter = rateLimit({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitHealthMax,
    standardHeaders: true,
    legacyHeaders: false,
    skip: rateSkip,
  });

  app.use(express.json({ limit: config.jsonLimit, strict: true }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.uploadMaxBytes },
  });

  function uploadSingle(req, res, next) {
    upload.single('file')(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'File exceeds the configured upload size limit.' });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({ error: 'Use multipart field name "file" for the upload.' });
        }
        return res.status(400).json({
          error: 'Upload rejected. Check file size, field name "file", and number of parts.',
        });
      }
      next(err);
    });
  }

  const limits = { maxLines: config.maxLines, maxChars: config.maxChars };

  app.post('/api/analyze', analyzeLimiter, async (req, res) => {
    try {
      const { desiredPov, text, povGuidelines, ignoreDialogueHeuristic } = readAnalyzeBody(req);
      const lines = splitLines(text);
      const verr = validateAnalyzeInputs(text, lines, limits);
      if (verr) {
        return res.status(400).json({ error: verr.error });
      }

      let result;
      try {
        result = await ollamaAnalyzeDocument(lines, desiredPov, povGuidelines);
      } catch (e) {
        result = heuristicFallback(lines, desiredPov, ignoreDialogueHeuristic, e, req);
      }

      res.json(result);
    } catch (err) {
      log('error', 'analyze_handler_error', {
        ...getRequestLogMeta(req),
        errMessage: err instanceof Error ? err.message.slice(0, 300) : 'unknown',
      });
      res.status(500).json({
        error: config.isProd ? 'Internal server error' : err instanceof Error ? err.message : 'Server error',
      });
    }
  });

  app.post('/api/analyze/stream', analyzeLimiter, async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') res.flushHeaders();

    const send = (obj) => {
      if (res.writableEnded) return;
      try {
        res.write(`data: ${JSON.stringify(obj)}\n\n`);
        if (typeof res.flush === 'function') res.flush();
      } catch {
        /* client disconnected */
      }
    };

    const ac = new AbortController();
    const onClose = () => ac.abort();
    req.on('close', onClose);

    try {
      const { desiredPov, text, povGuidelines, ignoreDialogueHeuristic } = readAnalyzeBody(req);
      const lines = splitLines(text);
      const verr = validateAnalyzeInputs(text, lines, limits);
      if (verr) {
        send({ type: 'error', error: verr.error });
        return;
      }

      const pub = getOllamaPublicConfig();
      send({ type: 'start', totalChunks: Math.max(1, Math.ceil(lines.length / pub.chunkLines)), chunkLines: pub.chunkLines });

      try {
        const result = await ollamaAnalyzeDocument(lines, desiredPov, povGuidelines, {
          signal: ac.signal,
          onProgress: ({ chunk, total }) => send({ type: 'progress', chunk, total }),
        });
        send({ type: 'complete', ...result });
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') {
          send({ type: 'cancelled' });
        } else {
          const result = heuristicFallback(lines, desiredPov, ignoreDialogueHeuristic, e, req);
          send({ type: 'complete', ...result });
        }
      }
    } catch (err) {
      log('error', 'analyze_stream_error', {
        ...getRequestLogMeta(req),
        errMessage: err instanceof Error ? err.message.slice(0, 300) : 'unknown',
      });
      send({
        type: 'error',
        error: config.isProd ? 'Internal server error' : err instanceof Error ? err.message : 'Server error',
      });
    } finally {
      req.removeListener('close', onClose);
      res.end();
    }
  });

  app.post('/api/upload', uploadLimiter, uploadSingle, async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
      }

      const name = req.file.originalname.toLowerCase();
      let text = '';

      if (name.endsWith('.txt') || name.endsWith('.md')) {
        text = req.file.buffer.toString('utf8');
      } else if (name.endsWith('.docx')) {
        const { value } = await mammoth.extractRawText({ buffer: req.file.buffer });
        text = value ?? '';
      } else {
        return res.status(400).json({ error: 'Supported: .txt, .md, .docx' });
      }

      res.json({ text, filename: req.file.originalname });
    } catch (err) {
      log('error', 'upload_failed', {
        ...getRequestLogMeta(req),
        errMessage: err instanceof Error ? err.message.slice(0, 200) : 'unknown',
      });
      res.status(500).json({
        error: config.isProd ? 'Upload failed' : err instanceof Error ? err.message : 'Upload failed',
      });
    }
  });

  app.get('/api/health', healthLimiter, async (_req, res) => {
    const base = ollamaBaseUrl();
    const model = ollamaModel();
    const pub = getOllamaPublicConfig();
    let up = false;
    try {
      const r = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(2500) });
      up = r.ok;
    } catch {
      up = false;
    }
    res.json({
      ok: true,
      version: pkgVersion,
      ollama: {
        up,
        baseUrl: base,
        model,
        chunkLines: pub.chunkLines,
        timeoutMs: pub.timeoutMs,
      },
      limits: { maxLines: config.maxLines, maxChars: config.maxChars },
      serveStatic: config.serveStatic,
    });
  });

  if (config.serveStatic) {
    if (!fs.existsSync(config.distDir)) {
      log('warn', 'serve_static_dist_missing', { path: config.distDir });
    } else {
      app.use(
        express.static(config.distDir, {
          index: false,
          maxAge: config.isProd ? '1y' : 0,
          immutable: config.isProd,
        })
      );
      app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
        res.setHeader('Cache-Control', 'no-store');
        res.sendFile(path.join(config.distDir, 'index.html'), (err) => (err ? next(err) : undefined));
      });
    }
  }

  app.use((err, req, res, _next) => {
    log('error', 'express_error', {
      ...getRequestLogMeta(req),
      errMessage: err instanceof Error ? err.message.slice(0, 300) : String(err).slice(0, 300),
    });
    if (res.headersSent) return;
    res.status(err.status || 500).json({
      error: config.isProd ? 'Internal server error' : err instanceof Error ? err.message : 'Server error',
    });
  });

  return app;
}
