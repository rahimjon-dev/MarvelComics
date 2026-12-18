import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticateTelegram } from '../middleware/auth.js';

export const libraryRouter = Router();

const readingProgressSchema = z.object({
  currentPage: z.number().int().min(1),
  totalPages: z.number().int().min(1).optional(),
  bookmarkedPage: z.number().int().min(1).nullable().optional(),
});

libraryRouter.get('/library', authenticateTelegram, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [favorites, history, aiComics] = await Promise.all([
      prisma.favorite.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          comic: {
            include: { category: true, characters: { include: { character: true } } },
          },
        },
      }),
      prisma.readingProgress.findMany({
        where: { userId },
        orderBy: { lastReadAt: 'desc' },
        include: {
          comic: {
            include: { category: true, characters: { include: { character: true } } },
          },
        },
      }),
      prisma.generatedComic.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          pages: {
            orderBy: { pageNumber: 'asc' },
            include: { panels: { orderBy: { panelNumber: 'asc' } } },
          },
        },
      }),
    ]);

    const favSet = new Set(favorites.map((f) => f.comicId));
    const progressMap = new Map(history.map((h) => [h.comicId, h]));

    res.json({
      favorites: favorites.map((f) => ({
        ...f.comic,
        characters: f.comic.characters.map((cc) => cc.character),
        isFavorite: true,
        readingProgress: progressMap.get(f.comicId) || null,
        favoritedAt: f.createdAt,
      })),
      history: history.map((h) => ({
        ...h.comic,
        characters: h.comic.characters.map((cc) => cc.character),
        isFavorite: favSet.has(h.comicId),
        readingProgress: {
          currentPage: h.currentPage,
          totalPages: h.totalPages,
          percentage: h.percentage,
          bookmarkedPage: h.bookmarkedPage,
          isCompleted: h.isCompleted,
          lastReadAt: h.lastReadAt,
        },
      })),
      bookmarks: history
        .filter((h) => h.bookmarkedPage !== null && h.bookmarkedPage !== undefined)
        .map((h) => ({
          ...h.comic,
          characters: h.comic.characters.map((cc) => cc.character),
          isFavorite: favSet.has(h.comicId),
          readingProgress: {
            currentPage: h.currentPage,
            totalPages: h.totalPages,
            percentage: h.percentage,
            bookmarkedPage: h.bookmarkedPage,
            isCompleted: h.isCompleted,
            lastReadAt: h.lastReadAt,
          },
        })),
      aiComics,
    });
  } catch (err) {
    next(err);
  }
});

libraryRouter.post('/favorites/:comicId', authenticateTelegram, async (req, res, next) => {
  try {
    const { comicId } = req.params;
    const comic = await prisma.comic.findUnique({ where: { id: comicId } });
    if (!comic) {
      return res.status(404).json({ error: 'Comic not found' });
    }

    await prisma.favorite.upsert({
      where: { userId_comicId: { userId: req.user.id, comicId } },
      update: {},
      create: { userId: req.user.id, comicId },
    });

    res.json({ isFavorite: true, comicId });
  } catch (err) {
    next(err);
  }
});

libraryRouter.delete('/favorites/:comicId', authenticateTelegram, async (req, res, next) => {
  try {
    const { comicId } = req.params;
    await prisma.favorite.deleteMany({
      where: { userId: req.user.id, comicId },
    });
    res.json({ isFavorite: false, comicId });
  } catch (err) {
    next(err);
  }
});

libraryRouter.put('/reading-progress/:comicId', authenticateTelegram, async (req, res, next) => {
  try {
    const { comicId } = req.params;
    const parsed = readingProgressSchema.parse(req.body);

    const comic = await prisma.comic.findUnique({
      where: { id: comicId },
      select: { id: true, pageCount: true },
    });
    if (!comic) {
      return res.status(404).json({ error: 'Comic not found' });
    }

    const totalPages = Math.max(1, comic.pageCount || parsed.totalPages || 1);
    const currentPage = Math.min(totalPages, Math.max(1, parsed.currentPage));
    const percentage = Math.min(100, Math.round((currentPage / totalPages) * 100));
    const isCompleted = currentPage >= totalPages;

    const existing = await prisma.readingProgress.findUnique({
      where: { userId_comicId: { userId: req.user.id, comicId } },
    });

    const bookmarkedPage =
      parsed.bookmarkedPage !== undefined
        ? parsed.bookmarkedPage
        : existing?.bookmarkedPage ?? null;

    const progress = await prisma.readingProgress.upsert({
      where: { userId_comicId: { userId: req.user.id, comicId } },
      update: {
        currentPage,
        totalPages,
        percentage,
        bookmarkedPage,
        isCompleted,
        lastReadAt: new Date(),
      },
      create: {
        userId: req.user.id,
        comicId,
        currentPage,
        totalPages,
        percentage,
        bookmarkedPage,
        isCompleted,
        lastReadAt: new Date(),
      },
    });

    res.json({ readingProgress: progress });
  } catch (err) {
    next(err);
  }
});

