import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { UPLOAD_ROOT } from './middleware/upload.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { getAiStatus } from './services/aiService.js';
import { getMarvelApiStatus } from './services/marvelApiService.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { comicsRouter } from './routes/comics.js';
import { libraryRouter } from './routes/library.js';
import { aiRouter } from './routes/ai.js';
import { adminRouter } from './routes/admin.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: (origin, cb) => {
        // Allow requests from Telegram WebView, configured client URL, or curl/server-to-server
        if (!origin || origin === env.clientUrl || env.nodeEnv === 'development') {
          return cb(null, true);
        }
        return cb(null, true);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve uploaded & seeded comic covers, pages, and generated panels
  app.use(
    '/uploads',
    express.static(UPLOAD_ROOT, {
      maxAge: env.nodeEnv === 'production' ? '7d' : '0',
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'marvel-comics-api',
      ai: getAiStatus(),
      marvelApi: getMarvelApiStatus(),
      devBypassEnabled: env.devBypassTelegramAuth,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', authRouter);
  app.use('/api', dashboardRouter);
  app.use('/api', comicsRouter);
  app.use('/api', libraryRouter);
  app.use('/api', aiRouter);
  app.use('/api', adminRouter);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

