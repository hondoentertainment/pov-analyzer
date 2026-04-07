/**
 * Structured logging — JSON lines in production (no manuscript text; use meta safely).
 * @param {'info'|'warn'|'error'|'debug'} level
 * @param {string} msg
 * @param {Record<string, unknown>} [meta]
 */
export function log(level, msg, meta) {
  if (process.env.SERVER_LOG_SILENT === '1') return;
  const isProd = process.env.NODE_ENV === 'production';
  const line = {
    time: new Date().toISOString(),
    level,
    msg,
    ...(meta && typeof meta === 'object' ? meta : {}),
  };
  if (isProd) {
    const out = JSON.stringify(line);
    if (level === 'error') console.error(out);
    else if (level === 'warn') console.warn(out);
    else console.log(out);
  } else {
    const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
    fn(`[${level}] ${msg}`, meta && Object.keys(meta).length ? meta : '');
  }
}

/**
 * @param {import('express').Request} req
 */
export function getRequestLogMeta(req) {
  return {
    requestId: req.id,
    method: req.method,
    path: req.path,
    ip: req.ip,
  };
}
