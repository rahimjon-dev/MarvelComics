import { ZodError } from 'zod';

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'API endpoint not found' });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file exceeds size limit' });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Resource already exists' });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record was not found' });
  }

  // Database unreachable / not configured (e.g. DATABASE_URL missing on Vercel).
  if (
    err.name === 'PrismaClientInitializationError' ||
    ['P1000', 'P1001', 'P1002', 'P1003', 'P1017'].includes(err.code) ||
    err.errorCode?.startsWith?.('P10')
  ) {
    console.error('[DatabaseError]', err.name, err.code || err.errorCode || '', err.message?.split('\n')[0]);
    return res.status(503).json({ error: 'Database is not available', code: 'DATABASE_UNAVAILABLE' });
  }

  const status = err.status || 500;
  if (status >= 500) {
    console.error('[ServerError]', err);
  }

  res.status(status).json({
    error: err.message || 'Internal server error',
    ...(err.code ? { code: err.code } : {}),
  });
}

