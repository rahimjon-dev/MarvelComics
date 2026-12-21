import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { SEED_ASSETS_ROOT, UPLOAD_ROOT } from './middleware/upload.js';
import { telegramRouter } from './routes/telegram.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { getAiStatus } from './services/aiService.js';
import { getMarvelApiStatus } from './services/marvelApiService.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { comicsRouter } from './routes/comics.js';
import { libraryRouter } from './routes/library.js';
import { aiRouter } from './routes/ai.js';
import { adminRouter } from './routes/admin.js';

const CLIENT_DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      // The Mini App page is embedded by Telegram (iframe on web.telegram.org)
      // and loads telegram-web-app.js + Google Fonts.
      frameguard: false,
      contentSecurityPolicy: {
        directives: {
          'script-src': ["'self'", 'https://telegram.org'],
          'img-src': ["'self'", 'data:', 'blob:', 'https:'],
          'connect-src': ["'self'", 'https:'],
          'frame-ancestors': ["'self'", 'https://web.telegram.org', 'https://*.telegram.org'],
        },
      },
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
  for (const root of [UPLOAD_ROOT, SEED_ASSETS_ROOT]) {
    app.use(
      '/uploads',
      express.static(root, {
        maxAge: env.nodeEnv === 'production' ? '7d' : '0',
      }),
    );
  }

  // Telegram bot updates (webhook mode, used on Vercel).
  app.use('/api', telegramRouter);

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

  // Serve the built Mini App (client/dist) from the same origin when it exists,
  // so a single HTTPS URL can be used as the Telegram Mini App URL.
  if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST, { index: false }));
    app.get(/^\/(?!api\/|uploads\/).*/, (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  app.use(errorHandler);

  return app;
}

