import 'dotenv/config';
import http from 'node:http';
import { loadConfig } from './config.mjs';
import { createApp } from './app.mjs';
import { log } from './logger.mjs';

const config = loadConfig();
const app = createApp(config);

const server = http.createServer(app);

server.listen(config.port, () => {
  log('info', 'server_listening', {
    port: config.port,
    serveStatic: config.serveStatic,
    nodeEnv: config.nodeEnv,
  });
  if (!config.isProd) {
    const u = `http://127.0.0.1:${config.port}`;
    console.log(config.serveStatic ? `POV Analyzer UI + API ${u}` : `POV Analyzer API ${u}`);
  }
});

function gracefulShutdown(signal) {
  log('info', 'shutdown_signal', { signal });
  server.close((err) => {
    if (err) {
      log('error', 'shutdown_error', { errMessage: err.message });
      process.exit(1);
    }
    log('info', 'shutdown_complete');
    process.exit(0);
  });
  setTimeout(() => {
    log('error', 'shutdown_forced');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
