import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticateTelegram, requireAdmin } from '../middleware/auth.js';
import { extensionFor, uploadCover, uploadPages } from '../middleware/upload.js';
import { saveUploadedFile } from '../lib/fileStore.js';
import { getMarvelApiStatus, searchMarvelOfficialComics } from '../services/marvelApiService.js';

export const adminRouter = Router();

adminRouter.use('/admin', authenticateTelegram, requireAdmin);

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const comicSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(3000),
  coverUrl: z.string().trim().min(1),
  releaseYear: z.coerce.number().int().min(1939).max(2100),
  issueNumber: z.coerce.number().int().min(1).default(1),
  genre: z.string().trim().min(2).max(80),
  series: z.string().trim().min(2).max(120),
  author: z.string().trim().max(120).optional().nullable(),
  illustrator: z.string().trim().max(120).optional().nullable(),
  popularity: z.coerce.number().int().min(0).default(100),
  isFeatured: z.boolean().default(false),
  categoryId: z.string().min(1),
  characterIds: z.array(z.string()).optional().default([]),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().nullable(),
  accentColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).default('#E62429'),
  sortOrder: z.coerce.number().int().default(0),
});

const characterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  alias: z.string().trim().max(80).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  accentColor: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).default('#E62429'),
  isTrending: z.boolean().default(false),
});

// Upload Cover
adminRouter.post('/admin/upload/cover', uploadCover.single('cover'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No cover image uploaded' });
    }
    const url = await saveUploadedFile('covers', req.file, extensionFor(req.file.mimetype));
    return res.json({ url });
  } catch (err) {
    return next(err);
  }
});

// Upload Pages to Comic
adminRouter.post(
  '/admin/comics/:id/pages',
  uploadPages.array('pages', 30),
  async (req, res, next) => {
    try {
      const comic = await prisma.comic.findUnique({
        where: { id: req.params.id },
        include: { pages: { orderBy: { pageNumber: 'desc' }, take: 1 } },
      });
      if (!comic) {
        return res.status(404).json({ error: 'Comic not found' });
      }
      const files = req.files || [];
      if (files.length === 0) {
        return res.status(400).json({ error: 'No page images uploaded' });
      }

      let nextPageNum = (comic.pages[0]?.pageNumber || 0) + 1;
      const created = [];
      for (const file of files) {
        const page = await prisma.comicPage.create({
          data: {
            comicId: comic.id,
            pageNumber: nextPageNum++,
            imageUrl: await saveUploadedFile('pages', file, extensionFor(file.mimetype)),
          },
        });
        created.push(page);
      }

      const totalPages = await prisma.comicPage.count({ where: { comicId: comic.id } });
      await prisma.comic.update({
        where: { id: comic.id },
        data: { pageCount: totalPages },
      });

      res.status(201).json({ pages: created, pageCount: totalPages });
    } catch (err) {
      next(err);
    }
  },
);

// Comics CRUD
adminRouter.post('/admin/comics', async (req, res, next) => {
  try {
    const data = comicSchema.parse(req.body);
    const baseSlug = slugify(data.title);
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const comic = await prisma.comic.create({
      data: {
        slug,
        title: data.title,
        description: data.description,
        coverUrl: data.coverUrl,
        releaseYear: data.releaseYear,
        issueNumber: data.issueNumber,
        genre: data.genre,
        series: data.series,
        author: data.author || null,
        illustrator: data.illustrator || null,
        popularity: data.popularity,
        isFeatured: data.isFeatured,
        categoryId: data.categoryId,
        characters: {
          create: data.characterIds.map((characterId) => ({ characterId })),
        },
      },
      include: { category: true, characters: { include: { character: true } } },
    });

    res.status(201).json({ comic });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/comics/:id', async (req, res, next) => {
  try {
    const data = comicSchema.partial().parse(req.body);
    const { characterIds, ...comicFields } = data;

    if (characterIds) {
      await prisma.comicCharacter.deleteMany({ where: { comicId: req.params.id } });
    }

    const comic = await prisma.comic.update({
      where: { id: req.params.id },
      data: {
        ...comicFields,
        ...(characterIds
          ? {
              characters: {
                create: characterIds.map((characterId) => ({ characterId })),
              },
            }
          : {}),
      },
      include: { category: true, characters: { include: { character: true } } },
    });

    res.json({ comic });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/comics/:id', async (req, res, next) => {
  try {
    await prisma.comic.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Categories CRUD
adminRouter.post('/admin/categories', async (req, res, next) => {
  try {
    const data = categorySchema.parse(req.body);
    const slug = slugify(data.name);
    const category = await prisma.category.create({
      data: { ...data, slug },
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/categories/:id', async (req, res, next) => {
  try {
    const data = categorySchema.partial().parse(req.body);
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ category });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/categories/:id', async (req, res, next) => {
  try {
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Characters CRUD
adminRouter.post('/admin/characters', async (req, res, next) => {
  try {
    const data = characterSchema.parse(req.body);
    const slug = slugify(data.name);
    const character = await prisma.character.create({
      data: { ...data, slug },
    });
    res.status(201).json({ character });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/characters/:id', async (req, res, next) => {
  try {
    const data = characterSchema.partial().parse(req.body);
    const character = await prisma.character.update({
      where: { id: req.params.id },
      data,
    });
    res.json({ character });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/characters/:id', async (req, res, next) => {
  try {
    await prisma.character.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Users management
adminRouter.get('/admin/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { favorites: true, readingProgress: true, generatedComics: true },
        },
      },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/users/:id/role', async (req, res, next) => {
  try {
    const { role } = z.object({ role: z.enum(['USER', 'ADMIN']) }).parse(req.body);
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// AI Generated Comics moderation
adminRouter.get('/admin/ai-comics', async (_req, res, next) => {
  try {
    const comics = await prisma.generatedComic.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, displayName: true, username: true, telegramId: true } },
        _count: { select: { pages: true } },
      },
    });
    res.json({ comics });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/ai-comics/:id', async (req, res, next) => {
  try {
    await prisma.generatedComic.delete({ where: { id: req.params.id } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Optional Official Marvel Comics API Integration
adminRouter.get('/admin/marvel/status', (_req, res) => {
  res.json(getMarvelApiStatus());
});

adminRouter.get('/admin/marvel/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const results = await searchMarvelOfficialComics({ titleStartsWith: q });
    res.json(results);
  } catch (err) {
    next(err);
  }
});

