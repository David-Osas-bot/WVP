import { randomUUID } from 'node:crypto';
import compression from 'compression';
import cors, { type CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { config } from './config.js';
import { db } from './lib/supabase.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/error.js';
import { adminRouter } from './routes/admin.js';
import { orgsRouter } from './routes/orgs.js';
import { publicRouter } from './routes/public.js';
import { verificationsRouter } from './routes/verifications.js';

function corsFor(origins: string[]): CorsOptions {
  return {
    // Unknown browser origins get no CORS headers (the browser blocks them). Non-browser clients send no Origin.
    origin: (origin, cb) => cb(null, !origin || origins.includes(origin)),
    maxAge: 600,
  };
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // Render sits behind a proxy; needed for correct client IPs
  app.disable('x-powered-by');

  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const id = String(req.headers['x-request-id'] ?? randomUUID());
        res.setHeader('x-request-id', id);
        return id;
      },
      serializers: {
        req: (req: { id: unknown; method: string; url: string }) => ({ id: req.id, method: req.method, url: req.url }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
      autoLogging: { ignore: (req) => req.url === '/health' || req.url === '/favicon.ico' },
      customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'),
    }),
  );
  app.use(helmet());
  app.use(compression());

  // The staff admin app and the customer app are different origins with different rules.
  const adminOrigins = config.adminCorsOrigins.length ? config.adminCorsOrigins : config.isProd ? [] : config.corsOrigins;
  const userCors = cors(corsFor(config.corsOrigins));
  const adminCors = cors(corsFor(adminOrigins));
  app.use((req, res, next) => (req.path.startsWith('/api/admin') ? adminCors(req, res, next) : userCors(req, res, next)));

  app.use(express.json({ limit: '100kb' }));
  app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  // Liveness: no dependencies, used by Render's health check.
  app.get('/health', (_req, res) => res.json({ ok: true }));
  // Readiness: confirms the database is reachable.
  app.get('/ready', async (_req, res) => {
    const started = Date.now();
    const { error } = await db.from('check_packages').select('id').limit(1);
    res.status(error ? 503 : 200).json({ ok: !error, db_ms: Date.now() - started });
  });

  app.use('/api/public', publicRouter);
  app.use('/api/verifications', verificationsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', orgsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
