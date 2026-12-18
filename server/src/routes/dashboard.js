import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticateTelegram } from '../middleware/auth.js';

export const dashboardRouter = Router();

function formatComicSummary(comic, favoriteSet, progressMap) {
  return {
    id: comic.id,
    slug: comic.slug,
    title: comic.title,
    description: comic.description,
    coverUrl: comic.coverUrl,
    releaseYear: comic.releaseYear,
    issueNumber: comic.issueNumber,
    genre: comic.genre,
    series: comic.series,
    author: comic.author,
    illustrator: comic.illustrator,
    popularity: comic.popularity,
    isFeatured: comic.isFeatured,
    pageCount: comic.pageCount,
    category: comic.category,
    characters: (comic.characters || []).map((cc) => cc.character),
    isFavorite: favoriteSet.has(comic.id),
    readingProgress: progressMap.get(comic.id) || null,
  };
}

dashboardRouter.get('/dashboard', authenticateTelegram, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [
      featuredRaw,
      popularRaw,
      recentRaw,
      trendingCharacters,
      userFavorites,
      userProgress,
    ] = await Promise.all([
      prisma.comic.findMany({
        where: { isFeatured: true },
        orderBy: { popularity: 'desc' },
        take: 8,
        include: { category: true, characters: { include: { character: true } } },
      }),
      prisma.comic.findMany({
        orderBy: { popularity: 'desc' },
        take: 10,
        include: { category: true, characters: { include: { character: true } } },
      }),
      prisma.comic.findMany({
        orderBy: [{ releaseYear: 'desc' }, { createdAt: 'desc' }],
        take: 10,
        include: { category: true, characters: { include: { character: true } } },
      }),
      prisma.character.findMany({
        where: { isTrending: true },
        orderBy: { name: 'asc' },
        take: 12,
        include: { _count: { select: { comics: true } } },
      }),
      prisma.favorite.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          comic: { include: { category: true, characters: { include: { character: true } } } },
        },
      }),
      prisma.readingProgress.findMany({
        where: { userId },
        orderBy: { lastReadAt: 'desc' },
        include: {
          comic: { include: { category: true, characters: { include: { character: true } } } },
        },
      }),
    ]);

    const favoriteSet = new Set(userFavorites.map((f) => f.comicId));
    const progressMap = new Map(
      userProgress.map((p) => [
        p.comicId,
        {
          currentPage: p.currentPage,
          totalPages: p.totalPages,
          percentage: p.percentage,
          bookmarkedPage: p.bookmarkedPage,
          isCompleted: p.isCompleted,
          lastReadAt: p.lastReadAt,
        },
      ]),
    );

    // Recommended: prioritize genres/categories matching user's favorites or high-rated unread issues
    const readIds = new Set(userProgress.map((p) => p.comicId));
    const favCategories = new Set(userFavorites.map((f) => f.comic.categoryId));
    const recommendedRaw = await prisma.comic.findMany({
      where: {
        id: { notIn: [...readIds].slice(0, 10) },
        ...(favCategories.size > 0 ? { categoryId: { in: [...favCategories] } } : {}),
      },
      orderBy: { popularity: 'desc' },
      take: 10,
      include: { category: true, characters: { include: { character: true } } },
    });

    const recommendedFinal =
      recommendedRaw.length >= 4
        ? recommendedRaw
        : popularRaw.filter((c) => !readIds.has(c.id)).slice(0, 10);

    res.json({
      featured: featuredRaw.map((c) => formatComicSummary(c, favoriteSet, progressMap)),
      popular: popularRaw.map((c) => formatComicSummary(c, favoriteSet, progressMap)),
      recentlyAdded: recentRaw.map((c) => formatComicSummary(c, favoriteSet, progressMap)),
      recommended: recommendedFinal.map((c) => formatComicSummary(c, favoriteSet, progressMap)),
      continueReading: userProgress
        .filter((p) => !p.isCompleted)
        .slice(0, 10)
        .map((p) => formatComicSummary(p.comic, favoriteSet, progressMap)),
      favorites: userFavorites
        .slice(0, 10)
        .map((f) => formatComicSummary(f.comic, favoriteSet, progressMap)),
      trendingCharacters: trendingCharacters.map((ch) => ({
        id: ch.id,
        slug: ch.slug,
        name: ch.name,
        alias: ch.alias,
        imageUrl: ch.imageUrl,
        accentColor: ch.accentColor,
        comicsCount: ch._count.comics,
      })),
    });
  } catch (err) {
    next(err);
  }
});

