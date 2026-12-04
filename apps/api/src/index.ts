import { config } from './config.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';

const server = createApp().listen(config.PORT, () => {
  logger.info(`API listening on :${config.PORT} (${config.NODE_ENV})`);
});

// Keep-alive must outlast the platform's proxy timeout, or users see random 502s.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

function shutdown(signal: string) {
  logger.info(`${signal} received, finishing in-flight requests`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref(); // do not hang forever
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => logger.error({ err: String(err) }, 'unhandled rejection'));
