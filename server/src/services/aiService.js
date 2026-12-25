import crypto from 'node:crypto';
import {
  AI_ART_STYLES,
  AI_FAN_CONTENT_DISCLAIMER,
  LANGUAGE_LABELS,
} from '../../../shared/constants.js';
import { env } from '../config/env.js';
import { saveFile } from '../lib/fileStore.js';

export class AiConfigurationError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'AiConfigurationError';
    this.status = 503;
    this.code = 'AI_NOT_CONFIGURED';
    this.details = details;
  }
}

const GATEWAY_BASE_URL = 'https://ai-gateway.vercel.sh/v1';

// Vercel AI Gateway is usable with an API key anywhere, or with the Vercel
// Function's OIDC token when it is chosen explicitly (provider "gateway").
function gatewayAvailable(config, explicit) {
  return Boolean(config.aiGatewayApiKey) || (explicit && Boolean(process.env.VERCEL || config.gatewayOidcToken));
}

function pickProvider(preferred, config) {
  if (preferred === 'gateway' && gatewayAvailable(config, true)) return 'gateway';
  if (preferred === 'gemini' && config.geminiApiKey) return 'gemini';
  if (config.openaiApiKey) return 'openai';
  if (config.geminiApiKey) return 'gemini';
  if (gatewayAvailable(config, false)) return 'gateway';
  return null;
}

export function getAiStatus(config = env) {
  const textProvider = pickProvider(config.aiTextProvider, config);
  const imageProvider = pickProvider(config.aiImageProvider, config);

  return {
    textConfigured: Boolean(textProvider),
    imageConfigured: Boolean(imageProvider),
    textProvider,
    imageProvider,
    ready: Boolean(textProvider && imageProvider),
    supportedEnvVars: [
      'OPENAI_API_KEY',
      'GEMINI_API_KEY',
      'AI_GATEWAY_API_KEY',
      'AI_TEXT_PROVIDER',
      'AI_IMAGE_PROVIDER',
    ],
  };
}

function buildStoryPrompt({
  title,
  prompt,
  pagesCount,
  panelsPerPage,
  artStyle,
  language,
  characters,
  genre,
}) {
  const langName = LANGUAGE_LABELS[language]?.englishName || 'English';
  const styleObj = AI_ART_STYLES.find((s) => s.id === artStyle) || AI_ART_STYLES[0];
  const charList = characters?.length ? characters.join(', ') : 'original superhero protagonists';

  return `You are an acclaimed comic-book scriptwriter creating an ORIGINAL fan-inspired superhero comic story (NOT an official Marvel Comics publication).

USER IDEA: ${prompt}
OPTIONAL TITLE: ${title || 'Create a bold, cinematic comic book title'}
TARGET LANGUAGE FOR ALL STORY TEXT (title, storyline, character descriptions, dialogue, narration): ${langName} (${language})
GENRE: ${genre}
FEATURED HEROES/CHARACTERS: ${charList}
ART STYLE: ${styleObj.name}
STRUCTURE: Exactly ${pagesCount} pages, and each page must have exactly ${panelsPerPage} panels.

RULES:
1. Respect intellectual property: frame this as an original fan-inspired story; avoid claiming it is an official Marvel publication.
2. Keep imagePrompt values in clear English so the image model renders accurate comic art, while keeping title, storyline, characterDescriptions, narration, and dialogue in ${langName}.
3. Make every panel visually distinct with dynamic camera angles, crisp action, and punchy comic-book dialogue.
4. Return ONLY valid JSON matching this exact schema:
{
  "title": "string",
  "storyline": "2-4 sentence synopsis of the full arc",
  "characterDescriptions": [
    { "name": "string", "role": "Hero | Ally | Villain", "description": "1-2 sentence visual & personality bio" }
  ],
  "pages": [
    {
      "pageNumber": 1,
      "title": "short page chapter heading",
      "panels": [
        {
          "panelNumber": 1,
          "sceneDescription": "detailed visual action description",
          "dialogue": "Character: spoken line",
          "narration": "short yellow caption box text",
          "charactersInScene": ["Name1"],
          "imagePrompt": "detailed English visual prompt for this single comic panel, no text/speech-bubbles in image"
        }
      ]
    }
  ]
}`;
}

function safeParseJson(rawText) {
  const trimmed = String(rawText || '').trim();
  const withoutFences = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(withoutFences);
}

async function generateStoryWithOpenAI(storyPrompt, config) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiTextModel,
      temperature: 0.8,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You output strictly valid JSON comic scripts.' },
        { role: 'user', content: storyPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI text API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  return safeParseJson(content);
}

async function generateStoryWithGemini(storyPrompt, config) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiTextModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: storyPrompt }] }],
      generationConfig: {
        temperature: 0.8,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini text API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return safeParseJson(text);
}

function gatewayToken(config) {
  return config.aiGatewayApiKey || config.gatewayOidcToken || process.env.VERCEL_OIDC_TOKEN || '';
}

async function gatewayFetch(path, body, config, label) {
  const token = gatewayToken(config);
  if (!token) {
    throw new AiConfigurationError('Vercel AI Gateway has no credentials (AI_GATEWAY_API_KEY or Vercel OIDC token).');
  }
  const res = await fetch(`${GATEWAY_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 403 && /customer_verification_required/.test(errText)) {
      throw new AiConfigurationError(
        'Vercel AI Gateway is not activated yet: add a credit card in the Vercel dashboard (AI Gateway) to use its free credits.',
        { provider: 'gateway', reason: 'customer_verification_required' },
      );
    }
    throw new Error(`AI Gateway ${label} API error (${res.status}): ${errText.slice(0, 300)}`);
  }
  return res.json();
}

async function generateStoryWithGateway(storyPrompt, config) {
  const data = await gatewayFetch(
    '/chat/completions',
    {
      model: config.aiGatewayTextModel,
      temperature: 0.8,
      messages: [
        { role: 'system', content: 'You output strictly valid JSON comic scripts. Reply with JSON only, no markdown.' },
        { role: 'user', content: storyPrompt },
      ],
    },
    config,
    'text',
  );
  return safeParseJson(data.choices?.[0]?.message?.content);
}

async function generateImageWithGateway(prompt, config) {
  const data = await gatewayFetch(
    '/images/generations',
    { model: config.aiGatewayImageModel, prompt, n: 1, size: '1024x1024' },
    config,
    'image',
  );
  const item = data.data?.[0];
  if (item?.b64_json) {
    return saveImageBuffer(Buffer.from(item.b64_json, 'base64'), sniffImageExt(item.b64_json));
  }
  if (item?.url) {
    const imgRes = await fetch(item.url);
    if (!imgRes.ok) throw new Error('Failed to download generated AI Gateway image');
    const buf = Buffer.from(await imgRes.arrayBuffer());
    return saveImageBuffer(buf, sniffImageExt(buf.toString('base64', 0, 12)));
  }
  throw new Error('AI Gateway image API returned no image payload');
}

// JPEG base64 starts with "/9j/", PNG with "iVBOR".
function sniffImageExt(base64Head) {
  return String(base64Head).startsWith('/9j/') ? '.jpg' : '.png';
}

async function saveImageBuffer(buffer, ext = '.png') {
  const filename = `ai-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  // Disk locally, database on Vercel (see lib/fileStore.js).
  return saveFile({ folder: 'generated', filename, buffer, mimeType: ext === '.png' ? 'image/png' : 'image/jpeg' });
}

async function generateImageWithOpenAI(prompt, config) {
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.openaiApiKey}`,
    },
    body: JSON.stringify({
      model: config.openaiImageModel,
      prompt,
      n: 1,
      size: '1024x1024',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI image API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const item = data.data?.[0];
  if (item?.b64_json) {
    return saveImageBuffer(Buffer.from(item.b64_json, 'base64'), '.png');
  }
  if (item?.url) {
    const imgRes = await fetch(item.url);
    if (!imgRes.ok) throw new Error('Failed to download generated OpenAI image');
    const arrBuf = await imgRes.arrayBuffer();
    return saveImageBuffer(Buffer.from(arrBuf), '.png');
  }
  throw new Error('OpenAI image API returned no image payload');
}

async function generateImageWithGemini(prompt, config) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiImageModel)}:predict?key=${encodeURIComponent(config.geminiApiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: { sampleCount: 1, aspectRatio: '1:1' },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini image API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const b64 = data.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) {
    throw new Error('Gemini Imagen API returned no image bytes');
  }
  return saveImageBuffer(Buffer.from(b64, 'base64'), '.png');
}

async function mapWithConcurrency(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withRateLimitRetry(fn, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if (i >= attempts || !/\((429|5\d\d)\)/.test(String(err.message))) throw err;
      await sleep(2000 * 2 ** (i - 1));
    }
  }
}

export async function generateFullAiComic(input, config = env) {
  const status = getAiStatus(config);
  if (!status.textConfigured || !status.imageConfigured) {
    throw new AiConfigurationError(
      'AI text or image generation API key is not configured on the server. Set OPENAI_API_KEY or GEMINI_API_KEY in .env.',
      { status },
    );
  }

  const storyPrompt = buildStoryPrompt(input);
  const script =
    status.textProvider === 'gateway'
      ? await generateStoryWithGateway(storyPrompt, config)
      : status.textProvider === 'gemini'
        ? await generateStoryWithGemini(storyPrompt, config)
        : await generateStoryWithOpenAI(storyPrompt, config);

  const styleObj = AI_ART_STYLES.find((s) => s.id === input.artStyle) || AI_ART_STYLES[0];
  const pages = Array.isArray(script.pages) ? script.pages.slice(0, input.pagesCount) : [];

  // Panel images are generated a few at a time (AI_IMAGE_CONCURRENCY,
  // default 3) so a full comic fits in the serverless time limit; provider
  // rate limits (HTTP 429) are retried with backoff.
  const generateImage = (prompt) =>
    withRateLimitRetry(() =>
      status.imageProvider === 'gateway'
        ? generateImageWithGateway(prompt, config)
        : status.imageProvider === 'gemini'
          ? generateImageWithGemini(prompt, config)
          : generateImageWithOpenAI(prompt, config),
    );

  const pagePanels = pages.map((page) =>
    (Array.isArray(page.panels) ? page.panels.slice(0, input.panelsPerPage) : []).map((panel) => ({
      panel,
      prompt: `${panel.imagePrompt || panel.sceneDescription}. Style: ${styleObj.promptSuffix}. Single comic book panel illustration, no speech bubbles, no text overlays.`,
    })),
  );
  const allPanels = pagePanels.flat();
  const imageUrls = await mapWithConcurrency(
    allPanels,
    Math.max(1, Number(process.env.AI_IMAGE_CONCURRENCY) || 3),
    (item) => generateImage(item.prompt),
  );

  let cursor = 0;
  const enrichedPages = pages.map((page, pIdx) => ({
    pageNumber: pIdx + 1,
    title: page.title ? String(page.title) : `Page ${pIdx + 1}`,
    layout: input.panelsPerPage <= 2 ? 'split' : 'grid',
    panels: pagePanels[pIdx].map(({ panel, prompt }, k) => ({
      panelNumber: k + 1,
      sceneDescription: String(panel.sceneDescription || ''),
      dialogue: panel.dialogue ? String(panel.dialogue) : null,
      narration: panel.narration ? String(panel.narration) : null,
      charactersInScene: Array.isArray(panel.charactersInScene) ? panel.charactersInScene : [],
      imageUrl: imageUrls[cursor++],
      imagePrompt: prompt,
    })),
  }));

  const coverUrl = enrichedPages[0]?.panels?.[0]?.imageUrl || null;
  const disclaimer = AI_FAN_CONTENT_DISCLAIMER[input.language] || AI_FAN_CONTENT_DISCLAIMER.en;

  return {
    title: String(input.title || script.title || 'Untitled Hero Saga').slice(0, 120),
    storyline: String(script.storyline || ''),
    characterDescriptions: Array.isArray(script.characterDescriptions)
      ? script.characterDescriptions
      : [],
    coverUrl,
    disclaimer,
    pages: enrichedPages,
  };
}

