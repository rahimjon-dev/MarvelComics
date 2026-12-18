import { Router } from 'express';
import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../../../shared/constants.js';
import { prisma } from '../lib/prisma.js';
import { authenticateTelegram } from '../middleware/auth.js';

export const authRouter = Router();

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(50).optional(),
  language: z.enum(SUPPORTED_LANGUAGES).optional(),
});

function serializeUser(user, isDevBypass = false) {
  return {
    id: user.id,
    telegramId: user.telegramId,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    photoUrl: user.photoUrl,
    language: user.language,
    role: user.role,
    onboardingCompleted: user.onboardingCompleted,
    isDevBypass,
    createdAt: user.createdAt,
  };
}

authRouter.post('/auth/telegram', authenticateTelegram, async (req, res) => {
  res.json({ user: serializeUser(req.user, req.isDevBypass) });
});

authRouter.get('/me', authenticateTelegram, async (req, res, next) => {
  try {
    const [favoritesCount, progressCount, aiComicsCount, recentHistory] = await Promise.all([
      prisma.favorite.count({ where: { userId: req.user.id } }),
      prisma.readingProgress.count({ where: { userId: req.user.id } }),
      prisma.generatedComic.count({ where: { userId: req.user.id } }),
      prisma.readingProgress.findMany({
        where: { userId: req.user.id },
        orderBy: { lastReadAt: 'desc' },
        take: 10,
        include: {
          comic: {
            include: { category: true },
          },
        },
      }),
    ]);

    res.json({
      user: serializeUser(req.user, req.isDevBypass),
      stats: {
        favoritesCount,
        progressCount,
        aiComicsCount,
      },
      recentHistory,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/me', authenticateTelegram, async (req, res, next) => {
  try {
    const payload = updateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(payload.displayName !== undefined ? { displayName: payload.displayName } : {}),
        ...(payload.language !== undefined ? { language: payload.language } : {}),
      },
    });
    res.json({ user: serializeUser(updated, req.isDevBypass) });
  } catch (err) {
    next(err);
  }
});

