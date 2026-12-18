import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticateTelegram } from '../middleware/auth.js';

export const comicsRouter = Router();

comicsRouter.get('/categories', authenticateTelegram, async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { comics: true } } },
    });
    res.json({
      categories: categories.map((c) => ({
        ...c,
        comicsCount: c._count.comics,
      })),
    });
  } catch (err) {
    next(err);
  }
});

comicsRouter.get('/characters', authenticateTelegram, async (_req, res, next) => {
  try {
    const characters = await prisma.character.findMany({
      orderBy: [{ isTrending: 'desc' }, { name: 'asc' }],
      include: { _count: { select: { comics: true } } },
    });
    res.json({
      characters: characters.map((ch) => ({
        ...ch,
        comicsCount: ch._count.comics,
      })),
    });
  } catch (err) {
    next(err);
  }
});

comicsRouter.get('/filters', authenticateTelegram, async (_req, res, next) => {
  try {
    const [yearsRows, seriesRows, categories, characters] = await Promise.all([
      prisma.comic.findMany({
        select: { releaseYear: true },
        distinct: ['releaseYear'],
        orderBy: { releaseYear: 'desc' },
      }),
      prisma.comic.findMany({
        select: { series: true },
        distinct: ['series'],
        orderBy: { series: 'asc' },
      }),
      prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
      prisma.character.findMany({ orderBy: { name: 'asc' } }),
    ]);

    res.json({
      years: yearsRows.map((r) => r.releaseYear),
      series: seriesRows.map((r) => r.series),
      categories,
      characters,
    });
  } catch (err) {
    next(err);
  }
});

comicsRouter.get('/comics', authenticateTelegram, async (req, res, next) => {
  try {
    const {
      q = '',
      category = '',
      character = '',
      year = '',
      series = '',
      sort = 'popular',
      page = '1',
      limit = '24',
    } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    const where = {};
    const search = String(q).trim();
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { series: { contains: search, mode: 'insensitive' } },
        { genre: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        {
          category: {
            name: { contains: search, mode: 'insensitive' },
          },
        },
        {
          characters: {
            some: {
              character: {
                OR: [
                  { name: { contains: search, mode: 'insensitive' } },
                  { alias: { contains: search, mode: 'insensitive' } },
                ],
              },
            },
          },
        },
      ];
    }

    if (category && category !== 'all') {
      where.category = { slug: String(category) };
    }

    if (character && character !== 'all') {
      where.characters = {
        some: {
          character: { slug: String(character) },
        },
      };
    }

    if (year && year !== 'all') {
      const parsedYear = Number(year);
      if (Number.isFinite(parsedYear)) {
        where.releaseYear = parsedYear;
      }
    }

    if (series && series !== 'all') {
      where.series = String(series);
    }

    let orderBy = [{ popularity: 'desc' }, { createdAt: 'desc' }];
    if (sort === 'newest') {
      orderBy = [{ releaseYear: 'desc' }, { createdAt: 'desc' }];
    } else if (sort === 'alphabetical') {
      orderBy = [{ title: 'asc' }];
    }

    const [total, comics, favorites, progresses] = await Promise.all([
      prisma.comic.count({ where }),
      prisma.comic.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: {
          category: true,
          characters: { include: { character: true } },
        },
      }),
      prisma.favorite.findMany({
        where: { userId: req.user.id },
        select: { comicId: true },
      }),
      prisma.readingProgress.findMany({
        where: { userId: req.user.id },
      }),
    ]);

    const favSet = new Set(favorites.map((f) => f.comicId));
    const progressMap = new Map(progresses.map((p) => [p.comicId, p]));

    res.json({
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
      comics: comics.map((comic) => ({
        ...comic,
        characters: comic.characters.map((cc) => cc.character),
        isFavorite: favSet.has(comic.id),
        readingProgress: progressMap.get(comic.id) || null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

comicsRouter.get('/comics/:idOrSlug', authenticateTelegram, async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    const comic = await prisma.comic.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        category: true,
        characters: { include: { character: true } },
        pages: { orderBy: { pageNumber: 'asc' } },
      },
    });

    if (!comic) {
      return res.status(404).json({ error: 'Comic not found' });
    }

    const [favorite, readingProgress] = await Promise.all([
      prisma.favorite.findUnique({
        where: { userId_comicId: { userId: req.user.id, comicId: comic.id } },
      }),
      prisma.readingProgress.findUnique({
        where: { userId_comicId: { userId: req.user.id, comicId: comic.id } },
      }),
    ]);

    res.json({
      comic: {
        ...comic,
        characters: comic.characters.map((cc) => cc.character),
        isFavorite: Boolean(favorite),
        readingProgress,
      },
    });
  } catch (err) {
    next(err);
  }
});

