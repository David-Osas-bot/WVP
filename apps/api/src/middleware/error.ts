import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Not found.' });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const requestId = String(req.headers['x-request-id'] ?? res.getHeader('x-request-id') ?? '');
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Some details are missing or invalid.',
      fields: err.flatten().fieldErrors,
    });
  }
  if (err instanceof HttpError) {
    if (err.status >= 500) logger.error({ requestId, err: err.message }, 'request failed');
    return res.status(err.status).json({ error: err.message });
  }
  logger.error({ requestId, err }, 'unhandled error');
  res.status(500).json({ error: 'Something went wrong on our side. Try again.', requestId });
}
