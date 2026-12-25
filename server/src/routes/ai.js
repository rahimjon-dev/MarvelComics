import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  AI_ART_STYLES,
  AI_CREATOR_LIMITS,
  SUPPORTED_LANGUAGES,
} from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { removeSupabaseImages } from '../lib/supabaseStorage.js';
import { authenticateTelegram } from '../middleware/auth.js';
import { generateFullAiComic, getAiStatus } from '../services/aiService.js';

export const aiRouter = Router();

const aiLimiter = rateLimit({
  windowMs: env.aiRateLimitWindowMs,
  max: env.aiRateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: {
    error: 'AI comic generation rate limit exceeded. Please wait a few minutes before creating another comic.',
  },
});

const validArtStyles = AI_ART_STYLES.map((s) => s.id);

const generateComicSchema = z.object({
  title: z.string().trim().max(AI_CREATOR_LIMITS.maxTitleLength).optional().default(''),
  prompt: z.string().trim().min(10).max(AI_CREATOR_LIMITS.maxPromptLength),
  pagesCount: z.number().int().min(AI_CREATOR_LIMITS.minPages).max(AI_CREATOR_LIMITS.maxPages),
  panelsPerPage: z
    .number()
    .int()
    .min(AI_CREATOR_LIMITS.minPanelsPerPage)
    .max(AI_CREATOR_LIMITS.maxPanelsPerPage),
  artStyle: z.enum(validArtStyles),
  language: z.enum(SUPPORTED_LANGUAGES).default('en'),
  characters: z.array(z.string().trim().min(1).max(60)).max(8).optional().default([]),
  genre: z.string().trim().min(2).max(60).default('Action & Adventure'),
});

aiRouter.get('/ai/status', authenticateTelegram, (_req, res) => {
  res.json(getAiStatus());
});

aiRouter.get('/ai/comics', authenticateTelegram, async (req, res, next) => {
  try {
    const comics = await prisma.generatedComic.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
          include: { panels: { orderBy: { panelNumber: 'asc' } } },
        },
      },
    });
    res.json({ comics });
  } catch (err) {
    next(err);
  }
});

aiRouter.get('/ai/comics/:id', authenticateTelegram, async (req, res, next) => {
  try {
    const comic = await prisma.generatedComic.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
          include: { panels: { orderBy: { panelNumber: 'asc' } } },
        },
      },
    });
    if (!comic) {
      return res.status(404).json({ error: 'Generated comic not found' });
    }
    res.json({ comic });
  } catch (err) {
    next(err);
  }
});

aiRouter.delete('/ai/comics/:id', authenticateTelegram, async (req, res, next) => {
  try {
    const comic = await prisma.generatedComic.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      select: { coverUrl: true, pages: { select: { panels: { select: { imageUrl: true } } } } },
    });
    const deleted = await prisma.generatedComic.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (deleted.count === 0) {
      return res.status(404).json({ error: 'Generated comic not found' });
    }
    if (comic) {
      const urls = [comic.coverUrl, ...comic.pages.flatMap((p) => p.panels.map((x) => x.imageUrl))];
      await removeSupabaseImages(urls);
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

aiRouter.post('/ai/generate', authenticateTelegram, aiLimiter, async (req, res, next) => {
  try {
    const input = generateComicSchema.parse(req.body);
    // On Vercel each request carries the function's OIDC token (used for AI Gateway).
    const result = await generateFullAiComic(input, { ...env, gatewayOidcToken: req.get('x-vercel-oidc-token') || '' });

    const saved = await prisma.generatedComic.create({
      data: {
        userId: req.user.id,
        title: result.title,
        prompt: input.prompt,
        storyline: result.storyline,
        characterDescriptions: result.characterDescriptions,
        artStyle: input.artStyle,
        genre: input.genre,
        language: input.language,
        pageCount: result.pages.length,
        panelsPerPage: input.panelsPerPage,
        status: 'READY',
        coverUrl: result.coverUrl,
        disclaimer: result.disclaimer,
        pages: {
          create: result.pages.map((page) => ({
            pageNumber: page.pageNumber,
            title: page.title,
            layout: page.layout,
            panels: {
              create: page.panels.map((panel) => ({
                panelNumber: panel.panelNumber,
                sceneDescription: panel.sceneDescription,
                dialogue: panel.dialogue,
                narration: panel.narration,
                charactersInScene: panel.charactersInScene,
                imageUrl: panel.imageUrl,
                imagePrompt: panel.imagePrompt,
              })),
            },
          })),
        },
      },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
          include: { panels: { orderBy: { panelNumber: 'asc' } } },
        },
      },
    });

    res.status(201).json({ comic: saved });
  } catch (err) {
    next(err);
  }
});

